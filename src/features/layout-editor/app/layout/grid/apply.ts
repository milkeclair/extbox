import { preserve } from "@web/structure/preserve";
import { lanes } from "./lanes";
import { type Cell, regular } from "./regular";
import type { GridRule } from "./rule";
import { styles } from "./styles";
import { validateGrid } from "./validate";
import { virtual } from "./virtual";

type Saved = ReturnType<typeof styles>;
const ignored = "style,script,template,link,meta";

function visible(node: Element): node is HTMLElement {
	return (
		node instanceof HTMLElement &&
		!node.matches(ignored) &&
		getComputedStyle(node).display !== "none"
	);
}

function draw(
	root: HTMLElement,
	{
		cells,
		rule,
		parent,
		arrange,
	}: {
		cells: Cell[];
		rule: GridRule;
		parent: Saved;
		arrange: ReturnType<typeof virtual>;
	},
) {
	// 一時的に幅がゼロでも、横送りのクリップ領域は維持する。
	if (!root.clientWidth && rule.direction !== "horizontal") {
		return;
	}

	const count = lanes(root.clientWidth, rule);
	const configured = { ...rule, count };
	const absolute = new Set(
		cells.filter(({ node }) => getComputedStyle(node).position === "absolute"),
	);

	if (cells.every((cell) => cell.full || absolute.has(cell))) {
		// スクロール位置は仮想リスト側で管理する。ブラウザーの補正が重なると再配置が続く。
		parent.set("overflow-anchor", "none");

		return arrange([...absolute], configured);
	}

	regular(
		cells.filter((cell) => !absolute.has(cell)),
		{ set: parent.set, rule: configured },
	);
}

function collect(
	root: HTMLElement,
	{
		saved,
		size,
		rule,
	}: {
		saved: Map<HTMLElement, Saved>;
		size: ResizeObserver;
		rule: Pick<GridRule, "selector">;
	},
) {
	const children = [...root.children].filter(visible);
	const keep = new Set(children);

	for (const [node, style] of saved) {
		if (!keep.has(node)) {
			style.restore();
			size.unobserve(node);
			saved.delete(node);
		}
	}

	return children.map((node) => {
		const style = saved.get(node) ?? styles(node);

		if (!saved.has(node)) {
			saved.set(node, style);
			size.observe(node);
		}

		return { node, set: style.set, full: !node.matches(rule.selector) };
	});
}

function observe(changes: MutationObserver, root: HTMLElement) {
	changes.observe(root, { childList: true, subtree: true });

	for (const node of root.children) {
		changes.observe(node, {
			attributes: true,
			attributeFilter: ["style", "class", "hidden", "role", "data-testid"],
		});
	}
}

function frames(redraw: () => (() => void) | undefined) {
	const pending: { id: number; move?: () => void } = { id: 0 };
	const changes = new MutationObserver(schedule);

	function schedule() {
		pending.move = undefined;
		scroll();
	}

	function scroll() {
		if (!pending.id) {
			pending.id = requestAnimationFrame(update);
		}
	}

	function update() {
		pending.id = 0;

		if (pending.move) {
			pending.move();
			// translate の書き込みを次のレイアウト変更として扱わない。
			changes.takeRecords();

			return;
		}

		pending.move = redraw();

		if (pending.move) {
			window.addEventListener("scroll", scroll, {
				capture: true,
				passive: true,
			});
		} else {
			window.removeEventListener("scroll", scroll, { capture: true });
		}
	}

	function stop() {
		cancelAnimationFrame(pending.id);
		changes.disconnect();
		window.removeEventListener("scroll", scroll, { capture: true });
	}

	return { schedule, changes, update, stop };
}

export function applyGrid(root: HTMLElement, rule: GridRule) {
	validateGrid(rule);
	const release = preserve(root);
	const parent = styles(root);
	const arrange = virtual(root);
	const saved = new Map<HTMLElement, Saved>();

	const { schedule, changes, update, stop } = frames(redraw);
	const size = new ResizeObserver(schedule);

	function redraw() {
		changes.disconnect();
		const cells = collect(root, { saved, size, rule });
		const move = cells.some((cell) => !cell.full)
			? draw(root, { cells, rule, parent, arrange })
			: undefined;
		observe(changes, root);

		return move;
	}

	function restore() {
		stop();
		size.disconnect();

		for (const style of saved.values()) {
			style.restore();
		}

		parent.restore();
		release();
	}

	try {
		size.observe(root);
		update();

		return restore;
	} catch (error) {
		restore();
		throw error;
	}
}
