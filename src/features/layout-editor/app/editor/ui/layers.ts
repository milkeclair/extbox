import { eyeIcon } from "@ui/components/icons/eye";
import { trashIcon } from "@ui/components/icons/trash";
import { type Layer, listLayers } from "../../layout/layers/list";
import type { Layout } from "../../layout/render/canvas";
import { identify } from "../../presets/snapshot/identify";
import { inheritLayer } from "../../presets/snapshot/inherit";
import { entrySelectors } from "../../presets/snapshot/selectors";
import type { Source } from "../../session/selection";
import type { Surface } from "./components/surface";
import { layerPreview } from "./preview";
import { layerSources } from "./sources";
import { targets } from "./targets";

export interface Layers {
	current: Layout;
	source: Source | undefined;
	preview: (layout: Layout) => () => void;
	select: (nodes: HTMLElement[]) => void;
	commit: (layout: Layout) => void;
}

const labels = {
	box: "位置とサイズ",
	flow: "並べ替え",
	widths: "類似要素の幅",
	hidden: "非表示",
	group: "グループ",
	locked: "位置固定",
	scroll: "内部スクロール",
};

function describe(layer: Layer<HTMLElement>, layout: Layout) {
	const node = layer.nodes[0];
	const box = layout.get(node)?.box;
	const name =
		node.ariaLabel ||
		node.id ||
		node.getAttribute("data-testid") ||
		node.role ||
		node.localName;
	const sizes =
		layer.kind === "box" ? [box?.width, box?.height] : [layer.rule?.width];

	const dimensions = sizes
		.map((size) => (size ? `${Math.round(size)}px` : "自動"))
		.join(" × ");
	const count = layer.nodes.length > 1 ? `${layer.nodes.length}件` : "";
	const detail = sizes.some(Boolean) ? dimensions : count;

	return { name, detail };
}

function layerDetail(
	entry: Layer<HTMLElement>,
	{
		current,
		skipped,
		label,
	}: { current: Layout; skipped: Set<HTMLElement>; label?: string },
) {
	const detail = document.createElement("small");
	const suffix = entry.nodes.some((node) => skipped.has(node))
		? "（今回のみ）"
		: "";
	const item = describe(entry, current);
	detail.textContent = item.name + suffix;

	if (item.detail) {
		const size = document.createElement("span");
		size.textContent = item.detail;
		detail.append(size);
	}

	if (label) {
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
	const { panel, button } = ui;
	const { current, select, commit } = layers;
	const preview = layerPreview(ui.overlay.layer, layers);
	const entries = listLayers(current);
	const owner = layerSources(layers);

	const skipped = skippedNodes(current);
	heading(panel, entries.length);

	for (const [index, entry] of entries.entries()) {
		const label = layerLabel({ index, entry, current });
		const origin = owner(entry);
		const row = document.createElement("div");
		row.onpointerenter = () => preview.show(entry);
		row.onpointerleave = preview.clear;
		row.className = "wide layerRow";
		const pick = button({
			label,
			parent: row,
			action: () => {
				pickLayer(entry, { select, ui });
			},
		});
		pick.append(layerDetail(entry, { current, skipped, label: origin.label }));

		const remove = button({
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
		panel.append(row);
	}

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
	const kind = shown ? "表示" : labels[entry.kind];

	return `${index + 1}　${kind}`;
}

function pickLayer(
	entry: Layer<HTMLElement>,
	{ select, ui }: { select: Layers["select"]; ui: Pick<Surface, "say"> },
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
	title.textContent = count ? `レイヤー（${count}）` : "変更はありません";
	panel.replaceChildren(title);
}
