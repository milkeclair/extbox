import { pointer } from "../interaction/pointer";
import type { canvas, Layout, Patch } from "../layout/canvas";
import { history } from "../layout/history";
import { outline } from "./outline";
import { properties } from "./properties";
import { surface } from "./surface";

export function openEditor(
	view: ReturnType<typeof canvas>,
	motion: boolean,
	onClose: (last?: HTMLElement) => void,
	showPresets: (
		ui: ReturnType<typeof surface>,
		apply: (layout: Layout) => void,
	) => void,
) {
	const previous = document.activeElement;
	const initial = view.layout;
	const edits = history(initial);
	const ui = surface();
	const { button, layer, panel, say } = ui;
	const items: HTMLElement[] = [];
	const controller = new AbortController();
	const { signal } = controller;
	const controls = pointer({
		ui,
		view,
		motion,
		selection: items,
		select,
		commit,
	});
	const undo = button("戻す", () => {
		edits.undo();
		refresh();
	});
	const redo = button("やり直す", () => {
		edits.redo();
		refresh();
	});
	const group = button("まとめる", toggleGroup);
	const adjust = button("調整", () => {
		const visible = adjust.ariaPressed !== "true";
		closePanel();
		if (visible) {
			adjust.ariaPressed = "true";
			panel.hidden = false;
			details();
		}
	});
	button("プリセット", () => {
		closePanel();
		panel.hidden = false;
		showPresets(ui, commit);
	});
	button("初期配置", () => {
		closePanel();
		commit(new Map());
		select([]);
	});
	button("キャンセル", () => finish(true));
	button("完了", () => finish(false));

	function closePanel() {
		panel.hidden = true;
		adjust.ariaPressed = "false";
		panel.replaceChildren();
	}
	function details() {
		if (adjust.ariaPressed === "true") {
			properties({ ui, items, layout: edits.current, commit });
		}
	}
	function select(nodes: HTMLElement[]) {
		items.splice(
			0,
			items.length,
			...nodes.filter((n) => n.isConnected && !edits.current.get(n)?.hidden),
		);
		group.disabled = items.length < 2;
		group.textContent =
			items[0] && edits.current.get(items[0])?.group ? "解除" : "まとめる";
		outline(ui, items);
		details();
	}
	const tracking = { frame: 0 };
	function track() {
		if (signal.aborted || controls.busy) {
			return;
		}
		outline(ui, items);
		if (view.moving) {
			tracking.frame = requestAnimationFrame(track);
		}
	}
	function refresh() {
		view.apply(edits.current, motion);
		undo.disabled = !edits.canUndo;
		redo.disabled = !edits.canRedo;
		select([...items]);
		cancelAnimationFrame(tracking.frame);
		if (view.moving) {
			track();
		}
		say(
			"ホイールで階層選択 ・ Shift で複数選択 ・ Alt で自由移動 ・ Esc で解除",
		);
	}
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
	function cancelDrag() {
		if (!controls.end(true)) {
			return false;
		}
		refresh();
		return true;
	}
	function finish(cancel: boolean) {
		cancelDrag();
		controller.abort();
		ui.host.remove();
		if (cancel) {
			view.apply(initial, motion);
		}
		if (previous instanceof HTMLElement && previous.isConnected) {
			previous.focus({ preventScroll: true });
		}
		onClose(cancel ? undefined : items[0]);
	}
	layer.onlostpointercapture = cancelDrag;
	layer.onpointercancel = cancelDrag;
	layer.ondblclick = (event) => {
		if (event.target instanceof HTMLElement && event.target.dataset.edge) {
			modify({ width: undefined, height: undefined });
		}
	};
	ui.host.addEventListener("keydown", (event) => {
		event.stopPropagation();
		if (event.key === "Escape") {
			event.preventDefault();
			if (cancelDrag()) {
				return;
			}
			if (!panel.hidden) {
				closePanel();
				layer.focus();
				return;
			}
			if (items.length) {
				select([]);
			} else {
				finish(true);
			}
			return;
		}
		if (controls.busy || event.composedPath()[0] instanceof HTMLInputElement) {
			return;
		}
		const key = event.key.toLowerCase();
		if (event.ctrlKey || event.metaKey) {
			if (key === "z") {
				event.preventDefault();
				(event.shiftKey ? redo : undo).click();
			}
			if (key === "g") {
				event.preventDefault();
				toggleGroup();
			}
		} else if (key === "delete" || key === "backspace") {
			event.preventDefault();
			modify({ hidden: true });
		}
	});
	window.addEventListener("blur", cancelDrag, { signal });
	window.addEventListener(
		"resize",
		() => {
			cancelDrag();
			outline(ui, items);
		},
		{ signal },
	);
	window.addEventListener(
		"scroll",
		() => {
			if (!controls.busy) {
				outline(ui, items);
			}
		},
		{ signal, capture: true },
	);
	refresh();
	return finish;
}
