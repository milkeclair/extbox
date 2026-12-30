import { Button } from "@ui/components/actions/Button";
import { IconButton } from "@ui/components/actions/IconButton";
import { EyeIcon } from "@ui/components/icons/Eye";
import { TrashIcon } from "@ui/components/icons/Trash";
import { type Layer, listLayers } from "../../layout/layers/list";
import type { Layout } from "../../layout/render/canvas";
import { identify } from "../../presets/snapshot/identify";
import { inheritLayer } from "../../presets/snapshot/inherit";
import { entrySelectors } from "../../presets/snapshot/selectors";
import type { Source } from "../../session/selection";
import type { Surface } from "./components/surface";
import { type Missing, MissingLayers } from "./missing";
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
	return (
		<span className="layerMeasure" key={label}>
			<span>{label}</span>
			<span>{Math.round(value)}px</span>
			<span>{owner}</span>
		</span>
	);
}

function layerDetail(
	entry: Layer<HTMLElement>,
	{
		skipped,
		label,
		rows,
	}: { skipped: Set<HTMLElement>; label?: string; rows: Measurement[] },
) {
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
	const measurements = entry.rule
		? [{ label: "幅", value: entry.rule.width, owner: label }]
		: rows;

	return (
		<small>
			{name}
			{count}
			{suffix}
			{measurements.length
				? measurements.map(measure)
				: label && <span className="layerSource">{label}</span>}
		</small>
	);
}

function skippedNodes(current: Layout) {
	const selectors = entrySelectors(current, (node) => identify(current, node));

	return new Set(
		[...current.keys()].filter((_node, index) => !selectors[index]),
	);
}

export function layerPanel(
	ui: Pick<Surface, "display" | "overlay" | "say">,
	layers: Layers,
) {
	const {
		current,
		actions: { select, commit },
	} = layers;
	const preview = layerPreview(ui.display, layers);
	const entries = listLayers(current);
	const owner = layerSources(layers);

	const skipped = skippedNodes(current);
	function remove(entry: Layer<HTMLElement>) {
		select([]);
		commit(
			inheritLayer(current, {
				base: layers.source?.base ?? new Map(),
				layer: entry,
			}),
		);
		ui.overlay.layer.focus({ preventScroll: true });
	}

	ui.display(
		"panel",
		<>
			<strong>レイヤー（{entries.length}）</strong>
			{entries.map((entry, index) => {
				const label = layerLabel({ index, entry, current });
				const origin = owner(entry);

				return (
					<div
						key={label}
						className="wide layerRow"
						onPointerEnter={() => preview.show(entry)}
						onPointerLeave={preview.clear}
					>
						<Button onClick={() => pickLayer(entry, { select, ui })}>
							{label}
							{layerDetail(entry, {
								skipped,
								label: origin.label,
								rows: origin.rows,
							})}
						</Button>
						<IconButton
							icon={origin.reveal ? EyeIcon : TrashIcon}
							label={origin.reveal ? "この範囲で表示" : `${label}の変更を削除`}
							disabled={origin.inherited && !origin.reveal}
							onClick={() => remove(entry)}
						/>
					</div>
				);
			})}
			<MissingLayers say={ui.say} recovery={layers.recovery} />
		</>,
	);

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
