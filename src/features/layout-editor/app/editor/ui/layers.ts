import { eyeIcon } from "@ui/components/icons/eye";
import { trashIcon } from "@ui/components/icons/trash";
import { type Layer, listLayers } from "../../layout/layers/list";
import type { Layout } from "../../layout/render/canvas";
import { identify } from "../../presets/snapshot/identify";
import { inheritLayer } from "../../presets/snapshot/inherit";
import { entrySelectors } from "../../presets/snapshot/selectors";
import type { Source } from "../../session/selection";
import type { Surface } from "./components/surface";
import { type Missing, missing } from "./missing";
import { layerPreview } from "./preview";
import { layerSources, type Measurement } from "./sources";
import { targets } from "./targets";

export interface Layers {
	recovery: Missing;
	current: Layout;
	source: Source | undefined;
	preview: (layout: Layout) => () => void;
	actions: {
		select: (nodes: HTMLElement[]) => void;
		commit: (layout: Layout) => void;
	};
}

const labels = {
	box: "位置とサイズ",
	grid: "グリッド配置",
	flow: "並べ替え",
	widths: "類似要素の幅",
	hidden: "非表示",
	group: "グループ",
	locked: "位置固定",
	scroll: "内部スクロール",
};

function measure({ label, value, owner }: Measurement) {
	const row = document.createElement("span");
	row.className = "layerMeasure";

	for (const text of [label, `${Math.round(value)}px`, owner]) {
		const cell = document.createElement("span");
		cell.textContent = text ?? "";
		row.append(cell);
	}

	return row;
}

function layerDetail(
	entry: Layer<HTMLElement>,
	{
		skipped,
		label,
		rows,
	}: { skipped: Set<HTMLElement>; label?: string; rows: Measurement[] },
) {
	const detail = document.createElement("small");
	const node = entry.nodes[0];
	const name =
		node.ariaLabel ||
		node.id ||
		node.getAttribute("data-testid") ||
		node.role ||
		node.localName;
	const suffix = entry.nodes.some((item) => skipped.has(item))
		? "（今回のみ）"
		: "";
	const count = entry.nodes.length > 1 ? `（${entry.nodes.length}件）` : "";
	detail.textContent = name + count + suffix;

	if (entry.rule) {
		detail.append(
			measure({ label: "幅", value: entry.rule.width, owner: label }),
		);
	} else if (rows.length) {
		detail.append(...rows.map(measure));
	} else if (label) {
		const origin = document.createElement("span");
		origin.textContent = label;
		origin.className = "layerSource";
		detail.append(origin);
	}

	return detail;
}

function skippedNodes(current: Layout) {
	const selectors = entrySelectors(current, (node) => identify(current, node));

	return new Set(
		[...current.keys()].filter((_node, index) => !selectors[index]),
	);
}

export function layerPanel(ui: Surface, layers: Layers) {
	const {
		current,
		actions: { select, commit },
	} = layers;
	const preview = layerPreview(ui.overlay.layer, layers);
	const entries = listLayers(current);
	const owner = layerSources(layers);

	const skipped = skippedNodes(current);
	heading(ui.panel, entries.length);

	for (const [index, entry] of entries.entries()) {
		const label = layerLabel({ index, entry, current });
		const origin = owner(entry);
		const row = document.createElement("div");
		row.onpointerenter = () => preview.show(entry);
		row.onpointerleave = preview.clear;
		row.className = "wide layerRow";
		const pick = ui.button({
			label,
			parent: row,
			action: () => {
				pickLayer(entry, { select, ui });
			},
		});
		pick.append(
			layerDetail(entry, { skipped, label: origin.label, rows: origin.rows }),
		);

		const remove = ui.button({
			label: origin.reveal ? "この範囲で表示" : `${label}の変更を削除`,
			icon: origin.reveal ? eyeIcon : trashIcon,
			parent: row,
			action: () => {
				select([]);
				commit(
					inheritLayer(current, {
						base: layers.source?.base ?? new Map(),
						layer: entry,
					}),
				);
				ui.overlay.layer.focus({ preventScroll: true });
			},
		});
		remove.disabled = origin.inherited && !origin.reveal;
		ui.panel.append(row);
	}

	missing(ui, layers.recovery);

	return preview.clear;
}

function layerLabel({
	index,
	entry,
	current,
}: {
	index: number;
	entry: Layer<HTMLElement>;
	current: Layout;
}) {
	const shown =
		entry.kind === "hidden" && current.get(entry.nodes[0])?.hidden === false;
	const grid = current.get(entry.nodes[0])?.collection?.grid;

	if (entry.kind === "grid" && grid) {
		return `${index + 1}　${grid.mode === "grid" ? "Grid" : "Masonry"}　${grid.count}${grid.direction === "vertical" ? "列" : "段"}`;
	}

	const kind = shown ? "表示" : labels[entry.kind];

	return `${index + 1}　${kind}`;
}

function pickLayer(
	entry: Layer<HTMLElement>,
	{
		select,
		ui,
	}: { select: Layers["actions"]["select"]; ui: Pick<Surface, "say"> },
) {
	const items = targets(entry).filter(
		(node) => node.isConnected && !!node.getClientRects().length,
	);

	if (!items.length) {
		return ui.say("現在は表示されていません");
	}

	items[0].scrollIntoView({ block: "nearest", inline: "nearest" });

	if (entry.kind !== "hidden") {
		select(items);
	}
}

function heading(panel: HTMLElement, count: number) {
	const title = document.createElement("strong");
	title.textContent = count ? `レイヤー（${count}）` : "レイヤー（0）";
	panel.replaceChildren(title);
}
