import type { canvas, Layout, Patch } from "../layout/canvas";
import { dock } from "../layout/dock";
import type { Surface } from "./surface";

interface Properties {
	view: ReturnType<typeof canvas>;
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

	appearance({ ui, current, change });

	button({
		label: "非表示",
		action: () => change({ hidden: true }),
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

	if (!current.docked) {
		button({
			label: current.scroll ? "スクロール解除" : "内部スクロール",
			action: () => change({ scroll: !current.scroll }),
			parent: panel,
		});
	}

	button({
		label: current.locked ? "固定解除" : "移動をロック",
		action: () => change({ locked: !current.locked }),
		parent: panel,
	});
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
	{ ui, layout, items, commit, view }: Properties,
	current: Patch,
) {
	const { button, panel } = ui;
	const fit = dock({ item: items[0], layout, view });

	if (fit && !current.locked) {
		button({
			label: "左欄に配置",
			action: () => commit(fit.arrange({ isLeft: true }).commit()),
			parent: panel,
		});
		button({
			label: "右欄に配置",
			action: () => commit(fit.arrange({ isLeft: false }).commit()),
			parent: panel,
		});
	}
}
