import { bookmarkIcon } from "@ui/components/icons/bookmark";
import { gridIcon } from "@ui/components/icons/grid";
import { layersIcon } from "@ui/components/icons/layers";
import { slidersIcon } from "@ui/components/icons/sliders";
import { type Properties, properties } from "./components/properties";
import type { Surface } from "./components/surface";
import { gridPanel } from "./grid";
import { type Layers, layerPanel } from "./layers";

export function panels(
	ui: Surface,
	{
		details: readDetails,
		readLayers,
		showPresets,
	}: {
		details: () => Omit<Properties, "ui">;
		readLayers: () => Layers;
		showPresets: () => void;
	},
) {
	const { button, panel } = ui;
	const active: { clear?: () => void; grid?: ReturnType<typeof gridPanel> } =
		{};
	const { adjust, grid, layers } = controls(button, toggle);
	button({
		icon: bookmarkIcon,
		label: "プリセット",
		action: () => {
			closePanel();
			panel.hidden = false;
			showPresets();
		},
	});

	function toggle(control: HTMLButtonElement) {
		const visible = control.ariaPressed !== "true";
		closePanel();

		if (visible) {
			control.ariaPressed = "true";
			panel.hidden = false;
			details();
		}
	}

	function closePanel() {
		active.clear?.();
		active.clear = undefined;
		active.grid = undefined;
		grid.ariaPressed = "false";
		panel.hidden = true;
		adjust.ariaPressed = "false";
		layers.ariaPressed = "false";
		panel.replaceChildren();
	}

	function details() {
		if (grid.ariaPressed === "true") {
			active.clear?.();
			active.grid ??= gridPanel(ui);
			active.clear = active.grid(readLayers(), readDetails().items);
		}

		if (layers.ariaPressed === "true") {
			active.clear?.();
			active.clear = layerPanel(ui, readLayers());
		}

		if (adjust.ariaPressed === "true") {
			properties({ ui, ...readDetails() });
		}
	}

	return { closePanel, details };
}

function controls(
	button: Surface["button"],
	toggle: (control: HTMLButtonElement) => void,
) {
	const adjust = button({
		icon: slidersIcon,
		label: "調整",
		action: () => toggle(adjust),
	});
	const grid = button({
		icon: gridIcon,
		label: "グリッド配置",
		action: () => toggle(grid),
	});
	const layers = button({
		icon: layersIcon,
		label: "レイヤー",
		action: () => toggle(layers),
	});

	return { adjust, grid, layers };
}
