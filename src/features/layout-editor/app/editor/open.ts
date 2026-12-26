import { toolIcon } from "@ui/components/actions/iconButton";
import { groupIcon } from "@ui/components/icons/group";
import { ungroupIcon } from "@ui/components/icons/ungroup";
import type { boxBounds } from "@web/geometry/bounds";
import type { drag } from "../layout/drag";
import type { hoverSelection } from "../layout/hover";
import type { canvas, Layout } from "../layout/render/canvas";
import type { choose } from "../layout/selection/choose";
import type { range } from "../layout/selection/range";
import { connectToolbar } from "./connectToolbar";
import { changes } from "./editing/changes";
import { history } from "./editing/history";
import { pointer } from "./events";
import { similarTool } from "./similar";
import { outline } from "./ui/components/outline";
import { surface } from "./ui/components/surface";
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

interface Callbacks {
	interrupt: () => void;
	inherit: (previous: Layout, next: Layout) => void;
	save?: (layout: Layout) => Promise<void>;
	onClose: () => void;
	showPresets: (
		ui: ReturnType<typeof surface>,
		apply: (layout: Layout) => boolean,
	) => void;
}

export interface EditorOptions {
	selection: SelectionTools;
	placement: {
		drag: typeof drag;
		boxBounds: typeof boxBounds;
	};
	view: ReturnType<typeof canvas>;
	callbacks: Callbacks;
}

export function openEditor(options: EditorOptions) {
	const { view, callbacks } = options;

	const initial = { layout: view.layout, focus: document.activeElement };
	const edits = history(initial.layout, callbacks.inherit);

	const items: HTMLElement[] = [];
	const controller = new AbortController();
	const { signal } = controller;
	const ui = surface(options.placement.boxBounds, signal);

	const editor: Editor = { view, edits, items, ui };
	const actions = changes({ items, edits }, refresh);

	const controls = pointer({
		ui,
		options,
		signal,
		items,
		actions: { select, commit: actions.commit, refresh },
	});
	const track = rendering({ editor, signal, controls });

	const cancelDrag = () => controls.end(true);
	const finish = closeEditor(
		{ editor, controller, initial, cancelDrag },
		callbacks.onClose,
	);
	const tools = connectToolbar({
		input: { controls, signal },
		editor,
		actions,
		display: { select, refresh },
		session: { ...callbacks, finish, cancelDrag },
	});

	tools.group.after(similarTool({ editor, commit: actions.commit, signal }));

	function select(nodes: HTMLElement[]) {
		updateSelection({ editor, tools, nodes });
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

	refresh();

	return finish;
}

interface CloseOptions {
	editor: Pick<Editor, "ui" | "view">;
	controller: AbortController;
	initial: { layout: Layout; focus: Element | null };
	cancelDrag: () => boolean;
}

function closeEditor(
	{ editor, controller, initial, cancelDrag }: CloseOptions,
	onClose: () => void,
) {
	const { ui, view } = editor;
	const previous = initial.focus;

	return function finish(shouldCancel: boolean) {
		cancelDrag();
		controller.abort();
		ui.host.remove();

		if (shouldCancel) {
			view.apply(initial.layout);
		}

		if (previous instanceof HTMLElement && previous.isConnected) {
			previous.focus({ preventScroll: true });
		}

		onClose();
	};
}
