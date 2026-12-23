import { bookmarkIcon } from "@ui/components/icons/bookmark";
import { layersIcon } from "@ui/components/icons/layers";
import { slidersIcon } from "@ui/components/icons/sliders";
import { type Properties, properties } from "./components/properties";
import type { Surface } from "./components/surface";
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
	const active: { clear?: () => void } = {};
	const adjust = button({
		icon: slidersIcon,
		label: "調整",
		action: () => toggle(adjust),
	});
	const layers = button({
		icon: layersIcon,
		label: "レイヤー",
		action: () => toggle(layers),
	});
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
		panel.hidden = true;
		adjust.ariaPressed = "false";
		layers.ariaPressed = "false";
		panel.replaceChildren();
	}

	function details() {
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
