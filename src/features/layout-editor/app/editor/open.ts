import type { canvas, Layout } from "../features/arrangement/canvas";
import { changes } from "../features/editing/changes";
import { history } from "../features/editing/history";
import { boxBounds } from "../features/geometry/bounds";
import { outline } from "../ui/components/outline";
import { surface } from "../ui/surface";
import type { toolbar } from "../ui/toolbar";
import { connectToolbar } from "./connectToolbar";
import { events } from "./events";
import { pointer } from "./gestures";

const instructions =
	"Alt＋ホイールで階層選択 ・ Shift で複数選択 ・ 中央で交換・端に挿入 ・ Esc で解除";

interface Editor {
	ui: ReturnType<typeof surface>;
	view: ReturnType<typeof canvas>;
	edits: ReturnType<typeof history>;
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
	group.textContent =
		items[0] && edits.current.get(items[0])?.group ? "解除" : "まとめる";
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

function cancelGesture(
	controls: ReturnType<typeof pointer>,
	refresh: () => void,
) {
	return () => {
		if (!controls.end(true)) {
			return false;
		}

		refresh();

		return true;
	};
}

function focusReturn() {
	const previous = document.activeElement;

	return () => {
		if (previous instanceof HTMLElement && previous.isConnected) {
			previous.focus({ preventScroll: true });
		}
	};
}

export interface EditorOptions {
	view: ReturnType<typeof canvas>;
	hasMotion: boolean;
	save?: (layout: Layout) => Promise<void>;
	onClose: (last?: HTMLElement) => void;
	showPresets: (
		ui: ReturnType<typeof surface>,
		apply: (layout: Layout) => void,
	) => void;
}

export function openEditor({
	view,
	hasMotion,
	save,
	onClose,
	showPresets,
}: EditorOptions) {
	const restoreFocus = focusReturn();
	const initial = view.layout;
	const edits = history(initial);
	const ui = surface(boxBounds);

	const items: HTMLElement[] = [];
	const controller = new AbortController();

	const editor = { view, edits, items, ui };
	const actions = changes({ items, edits }, refresh);
	const { modify, toggleGroup } = actions;

	const controls = pointer({
		ui,
		preview: { view, hasMotion },
		selection: items,
		select,
		commit: actions.commit,
	});
	const track = rendering({ editor, signal: controller.signal, controls });

	const cancelDrag = cancelGesture(controls, refresh);
	const tools = connectToolbar({
		editor,
		actions,
		select,
		refresh,
		session: { finish, save, showPresets },
	});

	function select(nodes: HTMLElement[]) {
		updateSelection({ editor, tools, nodes });
	}

	function refresh() {
		if (view.layout !== edits.current) {
			view.apply(edits.current, { shouldAnimate: hasMotion });
		}

		tools.undo.disabled = !edits.available.undo;
		tools.redo.disabled = !edits.available.redo;
		select([...items]);
		track();
		ui.say(instructions);
	}

	function finish(shouldCancel: boolean) {
		cancelDrag();
		controller.abort();
		ui.host.remove();

		if (shouldCancel) {
			view.apply(initial, { shouldAnimate: hasMotion });
		}

		restoreFocus();
		onClose(shouldCancel ? undefined : items[0]);
	}

	events({
		ui,
		controls,
		signal: controller.signal,
		escape: { items, cancelDrag, closePanel: tools.closePanel, select, finish },
		shortcuts: { undo: tools.undo, redo: tools.redo, modify, toggleGroup },
	});
	refresh();

	return finish;
}
