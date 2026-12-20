import { pointer } from "../interaction/pointer";
import type { canvas, Layout, Patch } from "../layout/canvas";
import { history } from "../layout/history";
import { events } from "./events";
import { outline } from "./outline";
import { surface } from "./surface";
import { toolbar } from "./toolbar";

interface Editor {
	ui: ReturnType<typeof surface>;
	view: ReturnType<typeof canvas>;
	edits: ReturnType<typeof history>;
	items: HTMLElement[];
}

interface SelectionOptions {
	editor: Editor;
	tools: ReturnType<typeof toolbar>;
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

function changes({ items, edits }: Editor, refresh: () => void) {
	function commit(next: Layout) {
		edits.commit(next);
		refresh();
	}

	function modify(patch: Patch) {
		if (!items.length) {
			return;
		}

		const next = new Map(edits.current);

		for (const item of items) {
			next.set(item, { ...next.get(item), ...patch });
		}

		commit(next);
	}

	function toggleGroup() {
		if (items.length >= 2) {
			modify({
				group: edits.current.get(items[0])?.group
					? undefined
					: crypto.getRandomValues(new Uint32Array(2)).join("-"),
			});
		}
	}

	return { commit, modify, toggleGroup };
}

interface EditorOptions {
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
	const previous = document.activeElement;
	const initial = view.layout;
	const edits = history(initial);
	const ui = surface();

	const items: HTMLElement[] = [];
	const controller = new AbortController();
	const { signal } = controller;

	const editor = { view, edits, items, ui };
	const actions = changes(editor, refresh);
	const controls = pointer({
		...editor,
		hasMotion,
		selection: items,
		select,
		commit: actions.commit,
	});
	const track = rendering({ editor, signal, controls });

	const bindings = { ...editor, ...actions, select, finish };
	const tools = toolbar({ ...bindings, save, refresh, showPresets });

	function select(nodes: HTMLElement[]) {
		updateSelection({ editor, tools, nodes });
	}

	function refresh() {
		if (view.layout !== edits.current) {
			view.apply(edits.current, { shouldAnimate: hasMotion });
		}

		tools.undo.disabled = !edits.canUndo;
		tools.redo.disabled = !edits.canRedo;
		select([...items]);
		track();
		ui.say(
			"Alt＋ホイールで階層選択 ・ Shift で複数選択 ・ 中央で交換・端に挿入 ・ Esc で解除",
		);
	}

	function cancelDrag() {
		if (!controls.end(true)) {
			return false;
		}

		refresh();

		return true;
	}

	function finish(shouldCancel: boolean) {
		cancelDrag();
		controller.abort();
		ui.host.remove();

		if (shouldCancel) {
			view.apply(initial, { shouldAnimate: hasMotion });
		}

		if (previous instanceof HTMLElement && previous.isConnected) {
			previous.focus({ preventScroll: true });
		}

		onClose(shouldCancel ? undefined : items[0]);
	}

	events({ ...bindings, controls, tools, signal, cancelDrag });
	refresh();

	return finish;
}
