import { findCollection } from "@web/collection/find";
import { ancestors } from "@web/traversal/ancestors";
import { type GridRule, limits } from "../../layout/grid/rule";
import type { Layout } from "../../layout/render/canvas";
import type { Surface } from "./components/surface";
import { highlight } from "./highlight";
import type { Layers } from "./layers";

type Group = NonNullable<ReturnType<typeof findCollection>>;
type Change = (value: Partial<GridRule>) => void;

function target(node: HTMLElement, current: Layout) {
	for (const root of ancestors(node)) {
		const grid = current.get(root)?.collection?.grid;

		if (grid) {
			return { root, selector: grid.selector };
		}
	}

	return findCollection(node);
}

function controls(
	ui: Pick<Surface, "panel" | "button">,
	{
		rule,
		change,
		hasGrid,
		isVirtual,
	}: { rule: GridRule; change: Change; hasGrid: boolean; isVirtual: boolean },
) {
	const { button, panel } = ui;
	const heading = document.createElement("strong");
	heading.textContent = "グリッド配置";
	panel.append(heading);

	for (const mode of ["grid", "masonry"] as const) {
		const btn = button({
			label: mode === "grid" ? "Grid" : "Masonry",
			parent: panel,
			action: () => change({ mode }),
		});
		btn.ariaPressed = String(hasGrid && rule.mode === mode);
	}

	for (const direction of ["vertical", "horizontal"] as const) {
		const btn = button({
			label: direction === "vertical" ? "縦スクロール" : "横スクロール",
			parent: panel,
			action: () => change({ direction }),
		});
		btn.ariaPressed = String(rule.direction === direction);
		btn.disabled = isVirtual && direction === "horizontal";

		if (btn.disabled) {
			btn.title = "この一覧はページ側が縦方向の表示位置を管理しています";
		}
	}

	stepper(ui, {
		label: rule.direction === "vertical" ? "列数" : "段数",
		value: rule.count,
		limit: limits.count,
		change: (count) => change({ count }),
	});
	stepper(ui, {
		label: "間隔",
		value: rule.gap,
		limit: limits.gap,
		change: (gap) => change({ gap }),
	});
}

function stepper(
	ui: Pick<Surface, "panel" | "button">,
	{
		label,
		value,
		limit,
		change,
	}: {
		label: string;
		value: number;
		limit: number;
		change: (amount: number) => void;
	},
) {
	const row = document.createElement("div");
	row.className = "wide gridStep";
	const text = document.createElement("span");
	text.textContent = label;
	row.append(text);
	const minimum = limit === limits.gap ? 0 : 1;
	const step = limit === limits.gap ? 2 : 1;
	const minus = ui.button({
		parent: row,
		label: "−",
		action: () => change(Math.max(minimum, value - step)),
	});
	minus.ariaLabel = `${label}を減らす`;
	minus.disabled = value <= minimum;
	const output = document.createElement("output");
	output.textContent = minimum ? String(value) : `${value}px`;
	row.append(output);
	const plus = ui.button({
		parent: row,
		label: "＋",
		action: () => change(Math.min(limit, value + step)),
	});
	plus.ariaLabel = `${label}を増やす`;
	plus.disabled = value >= limit;
	ui.panel.append(row);
}

function members(root: HTMLElement, selector: string) {
	return [...root.children].filter(
		(node): node is HTMLElement =>
			node instanceof HTMLElement && node.matches(selector),
	);
}

export function gridPanel(ui: Surface) {
	const selection: { group?: Group } = {};

	return (
		layers: Pick<Layers, "current" | "actions">,
		items: HTMLElement[],
	) => {
		ui.panel.replaceChildren();

		if (items.length) {
			selection.group = target(items[0], layers.current);
		}

		if (!selection.group?.root.isConnected || items.length > 1) {
			ui.panel.textContent = "一覧の項目を1つ選択してください";

			return;
		}

		const { root, selector } = selection.group;
		const previous = layers.current.get(root);
		const rule: GridRule = previous?.collection?.grid ?? {
			selector,
			mode: "grid",
			direction: "vertical",
			count: 2,
			gap: 12,
		};
		const nodes = () => members(root, selector);
		const isVirtual = nodes().some(
			(node) => getComputedStyle(node).position === "absolute",
		);

		function change(value: Partial<GridRule>) {
			const next = new Map(layers.current);
			next.set(root, {
				...previous,
				collection: { ...previous?.collection, grid: { ...rule, ...value } },
			});
			layers.actions.commit(next);
		}

		controls(ui, {
			rule,
			change,
			hasGrid: !!previous?.collection?.grid,
			isVirtual,
		});

		return watchItems({ root, nodes, layer: ui.overlay.layer });
	};
}

function watchItems({
	root,
	nodes,
	layer,
}: {
	root: HTMLElement;
	nodes: () => HTMLElement[];
	layer: HTMLElement;
}) {
	const preview = { clear: highlight(layer, nodes) };
	const changes = new MutationObserver(() => {
		preview.clear();
		preview.clear = highlight(layer, nodes);
	});
	changes.observe(root, { childList: true });

	return () => {
		changes.disconnect();
		preview.clear();
	};
}
