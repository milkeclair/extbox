import type { Layout, Patch } from "../layout/canvas";
import { dock } from "../layout/dock";
import { place } from "../layout/place";
import { dimensions } from "./dimensions";
import type { Surface } from "./surface";

interface Properties {
	ui: Surface;
	items: HTMLElement[];
	layout: Layout;
	commit: (layout: Layout) => void;
}
export function properties({ ui, items, layout, commit }: Properties) {
	const { panel, button } = ui;
	panel.replaceChildren();
	const first = items[0];
	if (!first) {
		panel.textContent = "ページ上でブロックを選択してください";

		return;
	}
	const current = layout.get(first) ?? {};
	function change(patch: Patch) {
		const next = new Map(layout);
		for (const node of items) {
			next.set(node, { ...layout.get(node), ...patch });
		}
		commit(next);
	}
	const box = first.getBoundingClientRect();
	const title = document.createElement("strong");
	title.textContent =
		items.length > 1
			? `${items.length} 件を選択中`
			: first.localName +
				"　" +
				Math.round(box.width) +
				" × " +
				Math.round(box.height);
	panel.append(title);
	if (items.length === 1) {
		const fit = dock(first, layout);
		if (fit && !current.fixed && !current.collapse && !current.locked) {
			button("左欄に配置", () => commit(fit(true)), panel);
			button("右欄に配置", () => commit(fit(false)), panel);
		}
	}
	dimensions(panel, current, items.length === 1 ? box : undefined, change);
	appearance(ui, current, change);
	if (items.length === 1) {
		position(ui, first, current, change);
	}
	fillGap({ ui, items, layout, commit }, current, box);
	button("非表示", () => change({ hidden: true }), panel);
	button(
		"選択を初期化",
		() => {
			const next = new Map(layout);
			for (const item of items) {
				next.delete(item);
			}
			commit(next);
		},
		panel,
	);
}

function appearance(
	ui: Surface,
	current: Patch,
	change: (patch: Patch) => void,
) {
	const { button, panel } = ui;
	button("前面へ", () => change({ z: 2147483000 }), panel);
	button("背面へ", () => change({ z: 0 }), panel);
	button(
		current.scroll ? "スクロール解除" : "内部スクロール",
		() => change({ scroll: !current.scroll }),
		panel,
	);
	button(
		current.locked ? "固定解除" : "移動をロック",
		() => change({ locked: !current.locked }),
		panel,
	);
}

function position(
	ui: Surface,
	first: HTMLElement,
	current: Patch,
	change: (patch: Patch) => void,
) {
	const { button, panel } = ui;
	const box = first.getBoundingClientRect();
	for (const [key, label] of [
		["fixed", "画面に固定"],
		["collapse", "空白を詰める"],
	] as const) {
		button(
			current[key] ? `解除・${label}` : label,
			() => {
				const detached = { ...current, fixed: false, collapse: false };
				if (current[key]) {
					change({ ...detached, x: 0, y: 0 });

					return;
				}
				const parent = first.offsetParent?.getBoundingClientRect();
				const abs = key === "collapse";
				change({
					...detached,
					[key]: true,
					x: box.x - (abs ? (parent?.x ?? -scrollX) : 0),
					y: box.y - (abs ? (parent?.y ?? -scrollY) : 0),
					width: box.width,
					height: box.height,
				});
			},
			panel,
		);
	}
}

function fillGap(
	{ ui, items, layout, commit }: Properties,
	current: Patch,
	box: DOMRect,
) {
	const { button, panel } = ui;
	if (
		items.length === 2 &&
		(current.x || current.y) &&
		!current.fixed &&
		!current.collapse
	) {
		button(
			"元の空白を埋める",
			() => {
				const second = items[1];
				const from = second.getBoundingClientRect();
				const target = {
					x: box.x - (current.x ?? 0),
					y: box.y - (current.y ?? 0),
					width: box.width,
					height: box.height,
				};
				commit(
					new Map(layout).set(second, place(layout, second, from, target)),
				);
			},
			panel,
		).title = "最初に選んだブロックの元の位置に、次のブロックを配置";
	}
}
