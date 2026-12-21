import { trashIcon } from "@ui/components/icons/trash";
import type { Layout } from "../../layout/canvas";
import { type Layer, listLayers } from "../../layout/layers/list";
import { removeLayer } from "../../layout/layers/remove";
import type { Surface } from "./surface";

export interface Layers {
	current: Layout;
	select: (nodes: HTMLElement[]) => void;
	commit: (layout: Layout) => void;
}

const labels = {
	box: "位置・サイズ",
	flow: "並べ替え",
	widths: "類似要素の幅",
	hidden: "非表示",
	group: "グループ",
	locked: "位置固定",
	scroll: "内部スクロール",
};

function targets({ nodes, rule }: Layer<HTMLElement>) {
	if (!rule) {
		return nodes;
	}

	return [...nodes[0].querySelectorAll<HTMLElement>(rule.selector)].filter(
		(node) => !rule.excluded?.has(node),
	);
}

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

	return [name, detail].filter(Boolean).join(" · ");
}

export function layerPanel(ui: Surface, { current, select, commit }: Layers) {
	const { panel, button } = ui;
	const entries = listLayers(current);
	const title = document.createElement("strong");
	title.textContent = entries.length
		? `レイヤー · ${entries.length}`
		: "変更はありません";
	panel.replaceChildren(title);

	for (const [index, entry] of entries.entries()) {
		const label = `${index + 1}　${labels[entry.kind]}`;
		const row = document.createElement("div");
		row.className = "wide layerRow";
		const pick = button({
			label,
			parent: row,
			action: () => {
				const items = targets(entry).filter(
					(node) => node.isConnected && !!node.getClientRects().length,
				);

				if (!items.length) {
					return ui.say("現在は表示されていません");
				}

				items[0].scrollIntoView({ block: "nearest", inline: "nearest" });
				select(items);
			},
		});
		const detail = document.createElement("small");
		detail.textContent = describe(entry, current);
		pick.append(detail);
		button({
			label: `${label}の変更を削除`,
			icon: trashIcon,
			parent: row,
			action: () => {
				select([]);
				commit(removeLayer(current, entry));
				ui.overlay.layer.focus({ preventScroll: true });
			},
		});
		panel.append(row);
	}
}
