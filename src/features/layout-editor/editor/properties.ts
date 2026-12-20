import type { Layout, Patch } from "../layout/canvas";
import { dock } from "../layout/dock";
import { dimensions } from "./dimensions";
import { fillGap } from "./fillGap";
import type { Surface } from "./surface";

export interface Properties {
	ui: Surface;
	items: HTMLElement[];
	layout: Layout;
	commit: (layout: Layout) => void;
}

export function properties(options: Properties) {
	const { ui, items, layout, commit } = options;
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
	panel.append(selectionTitle(items, box));

	if (items.length === 1) {
		dockButtons(options, current);
	}

	dimensions({
		panel,
		current,
		box: items.length === 1 ? box : undefined,
		change,
	});
	appearance({ ui, current, change });

	if (items.length === 1) {
		position({ ui, first, current, change });
	}

	fillGap({ properties: options, current, box });
	button({
		label: "非表示",
		action: () => change({ hidden: true }),
		parent: panel,
	});
	button({
		label: "選択を初期化",
		action: () => {
			const next = new Map(layout);

			for (const item of items) {
				next.delete(item);
			}

			commit(next);
		},
		parent: panel,
	});
}

interface AppearanceOptions {
	ui: Surface;
	current: Patch;
	change: (patch: Patch) => void;
}

function appearance({ ui, current, change }: AppearanceOptions) {
	const { button, panel } = ui;
	button({
		label: "前面へ",
		action: () => change({ z: 2147483000 }),
		parent: panel,
	});
	button({ label: "背面へ", action: () => change({ z: 0 }), parent: panel });
	button({
		label: current.scroll ? "スクロール解除" : "内部スクロール",
		action: () => change({ scroll: !current.scroll }),
		parent: panel,
	});
	button({
		label: current.locked ? "固定解除" : "移動をロック",
		action: () => change({ locked: !current.locked }),
		parent: panel,
	});
}

interface PositionOptions {
	ui: Surface;
	first: HTMLElement;
	current: Patch;
	change: (patch: Patch) => void;
}

function position({ ui, first, current, change }: PositionOptions) {
	const { button, panel } = ui;
	const box = first.getBoundingClientRect();

	for (const [key, label] of [
		["fixed", "画面に固定"],
		["collapse", "空白を詰める"],
	] as const) {
		button({
			label: current[key] ? `解除・${label}` : label,
			action: () => {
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
			parent: panel,
		});
	}
}

function selectionTitle(items: HTMLElement[], box: DOMRect) {
	const title = document.createElement("strong");
	title.textContent =
		items.length > 1
			? `${items.length} 件を選択中`
			: items[0].localName +
				"　" +
				Math.round(box.width) +
				" × " +
				Math.round(box.height);

	return title;
}

function dockButtons(
	{ ui, layout, items, commit }: Properties,
	current: Patch,
) {
	const { button, panel } = ui;
	const fit = dock(items[0], layout);

	if (fit && !current.fixed && !current.collapse && !current.locked) {
		button({
			label: "左欄に配置",
			action: () => commit(fit(true)),
			parent: panel,
		});
		button({
			label: "右欄に配置",
			action: () => commit(fit(false)),
			parent: panel,
		});
	}
}
