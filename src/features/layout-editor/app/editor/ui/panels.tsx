import { IconButton } from "@ui/components/actions/IconButton";
import { BookmarkIcon } from "@ui/components/icons/Bookmark";
import { GridIcon } from "@ui/components/icons/Grid";
import { LayersIcon } from "@ui/components/icons/Layers";
import { SlidersIcon } from "@ui/components/icons/Sliders";
import { type Properties, PropertiesPanel } from "./components/properties";
import type { Surface } from "./components/surface";
import { gridPanel } from "./grid";
import { type Layers, layerPanel } from "./layers";

type Panel = "grid" | "layers" | "adjust";
interface Options {
	details: () => Properties;
	readLayers: () => Layers;
	showPresets: () => void;
	render: () => void;
}

export function panels(ui: Surface, options: Options) {
	const active: {
		panel?: Panel;
		clear?: () => void;
		grid?: ReturnType<typeof gridPanel>;
	} = {};

	function closePanel() {
		active.clear?.();
		active.clear = undefined;
		active.grid = undefined;
		active.panel = undefined;
		ui.display("panel", null);
		options.render();
	}

	function details() {
		active.clear?.();

		if (active.panel === "grid") {
			active.grid ??= gridPanel(ui);
			active.clear = active.grid(options.readLayers(), options.details().items);
		} else if (active.panel === "layers") {
			active.clear = layerPanel(ui, options.readLayers());
		} else if (active.panel === "adjust") {
			ui.display("panel", <PropertiesPanel {...options.details()} />);
		}
	}

	function toggle(panel: Panel) {
		const visible = active.panel !== panel;
		closePanel();

		if (visible) {
			active.panel = panel;
			details();
			options.render();
		}
	}

	function controls() {
		return (
			<PanelButtons
				panel={active.panel}
				toggle={toggle}
				presets={() => {
					closePanel();
					options.showPresets();
				}}
			/>
		);
	}

	return { closePanel, details, controls };
}

function PanelButtons({
	panel,
	toggle,
	presets,
}: {
	panel?: Panel;
	toggle: (panel: Panel) => void;
	presets: () => void;
}) {
	return (
		<>
			<IconButton
				label="調整"
				icon={SlidersIcon}
				aria-pressed={panel === "adjust"}
				onClick={() => toggle("adjust")}
			/>
			<IconButton
				label="グリッド配置"
				icon={GridIcon}
				aria-pressed={panel === "grid"}
				onClick={() => toggle("grid")}
			/>
			<IconButton
				label="レイヤー"
				icon={LayersIcon}
				aria-pressed={panel === "layers"}
				onClick={() => toggle("layers")}
			/>
			<IconButton label="プリセット" icon={BookmarkIcon} onClick={presets} />
		</>
	);
}
