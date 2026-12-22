import { toolIcon } from "@ui/components/actions/iconButton";
import { groupIcon } from "@ui/components/icons/group";
import { ungroupIcon } from "@ui/components/icons/ungroup";
import type { boxBounds } from "@web/geometry/bounds";
import type { canvas, Layout } from "../layout/canvas";
import type { drag } from "../layout/drag";
import type { hoverSelection } from "../layout/hover";
import type { choose } from "../layout/selection/choose";
import type { range } from "../layout/selection/range";
import { connectToolbar } from "./connectToolbar";
import { pointer } from "./events";
import { changes } from "./features/editing/changes";
import { history } from "./features/editing/history";
import { similarTool } from "./similar";
import { outline } from "./ui/components/outline";
import { surface } from "./ui/surface";
import type { toolbar } from "./ui/toolbar";

interface SelectionTools {
	choose: typeof choose;
	range: typeof range;
	hoverSelection: typeof hoverSelection;
}

interface Editor {
	ui: ReturnType<typeof surface>;
	view: ReturnType<typeof canvas>;
	edits: ReturnType<typeof history<HTMLElement>>;
	items: HTMLElement[];
	last?: HTMLElement;
}

interface SelectionOptions {
	editor: Editor;
	tools: Pick<ReturnType<typeof toolbar>, "group" | "details">;
	nodes: HTMLElement[];
}

function updateSelection({ editor, tools, nodes }: SelectionOptions) {
	const { ui, items, edits } = editor;
	const { group, details } = tools;
	items.splice(
		0,
		items.length,
		...nodes.filter(
			(node) => node.isConnected && !edits.current.get(node)?.hidden,
		),
	);
	group.disabled = items.length < 2;
	const groupId = items[0] && edits.current.get(items[0])?.group;
	toolIcon(
		group,
		groupId
			? { label: "解除", icon: ungroupIcon }
			: { label: "まとめる", icon: groupIcon },
	);
	outline({ ui, items });
	details();
}

interface RenderingOptions {
	editor: Editor;
	signal: AbortSignal;
	controls: ReturnType<typeof pointer>;
}

function rendering({ editor, signal, controls }: RenderingOptions) {
	const { ui, view, items } = editor;
	const tracking = { frame: 0 };
	signal.addEventListener("abort", () => cancelAnimationFrame(tracking.frame));
	function track() {
		if (signal.aborted || controls.busy) {
			return;
		}

		outline({ ui, items });

		if (view.moving) {
			tracking.frame = requestAnimationFrame(track);
		}
	}

	return () => {
		cancelAnimationFrame(tracking.frame);

		if (view.moving) {
			track();
		}
	};
}

export interface EditorOptions {
	selection: SelectionTools;
	placement: {
		drag: typeof drag;
		boxBounds: typeof boxBounds;
		hasMotion: boolean;
	};
	view: ReturnType<typeof canvas>;
	callbacks: {
		interrupt: () => void;

		save?: (layout: Layout) => Promise<void>;
		onClose: (last?: HTMLElement) => void;
		showPresets: (
			ui: ReturnType<typeof surface>,
			apply: (layout: Layout) => boolean,
		) => void;
	};
}

export function openEditor(options: EditorOptions) {
	const { view, callbacks } = options;
	const previous = document.activeElement;

	const initial = view.layout;
	const edits = history(initial);
	const ui = surface(options.placement.boxBounds);

	const items: HTMLElement[] = [];
	const controller = new AbortController();

	const editor: Editor = { view, edits, items, ui };
	const actions = changes({ items, edits }, refresh);

	const controls = pointer({
		ui,
		options,
		signal: controller.signal,
		items,
		actions: { select, commit: actions.commit, refresh },
	});
	const track = rendering({ editor, signal: controller.signal, controls });

	const cancelDrag = () => controls.end(true);
	const tools = connectToolbar({
		input: { controls, signal: controller.signal },
		editor,
		actions,
		display: { select, refresh },
		session: { ...callbacks, finish, cancelDrag },
	});

	tools.group.after(
		similarTool({ editor, commit: actions.commit, signal: controller.signal }),
	);

	function select(nodes: HTMLElement[]) {
		updateSelection({ editor, tools, nodes });

		if (items[0]) {
			editor.last = items[0];
		}
	}

	function refresh() {
		if (view.layout !== edits.current) {
			view.apply(edits.current);
		}

		tools.undo.disabled = !edits.available.undo;
		tools.redo.disabled = !edits.available.redo;
		select([...items]);
		track();
		ui.say("");
	}

	function finish(shouldCancel: boolean) {
		cancelDrag();
		controller.abort();
		ui.host.remove();

		if (shouldCancel) {
			view.apply(initial);
		}

		if (previous instanceof HTMLElement && previous.isConnected) {
			previous.focus({ preventScroll: true });
		}

		callbacks.onClose(shouldCancel ? undefined : editor.last);
	}
	refresh();

	return finish;
}
