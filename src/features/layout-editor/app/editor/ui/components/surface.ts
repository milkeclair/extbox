import { createButton } from "@ui/components/actions/createButton";
import { toolIcon } from "@ui/components/actions/iconButton";
import { addHandles } from "@ui/layouts/overlay/handles";
import { createHost } from "@ui/layouts/overlay/host";
import { createControls } from "@ui/layouts/toolbar/controls";
import { guides } from "./guides";

interface ButtonOptions {
	label: string;
	action: () => void;
	parent?: HTMLElement;
	icon?: string;
}

function createLayer() {
	const layer = document.createElement("div");
	layer.id = "layer";
	layer.tabIndex = -1;
	const hints = document.createElement("div");
	hints.id = "hints";
	const frame = document.createElement("div");
	frame.id = "frame";
	frame.hidden = true;
	const tag = document.createElement("span");
	frame.append(tag);
	addHandles(frame);
	layer.append(hints, frame);

	return { layer, hints, frame, tag, guides: guides(layer) };
}

export function surface(
	bounds: (boxes: DOMRect[]) => Pick<DOMRect, "x" | "y" | "width" | "height">,
	signal: AbortSignal,
) {
	const { host, shadow } = createHost("layout-editor");
	const overlay = createLayer();
	const { layer } = overlay;
	const { toolbar, tools, panel, status } = createControls(
		"レイアウト編集",
		signal,
	);
	shadow.append(layer, toolbar, panel, status);
	document.documentElement.append(host);
	layer.focus({ preventScroll: true });
	function say(text: string, mode?: "silent") {
		status.classList.toggle("silent", mode === "silent");
		status.textContent = text;
	}

	function button({ label, action, icon, parent = tools }: ButtonOptions) {
		const control = createButton({ label, action });

		if (icon) {
			toolIcon(control, { label, icon });
		}

		parent.append(control);

		return control;
	}

	return { host, overlay: { ...overlay, bounds }, panel, say, button };
}
export type Surface = ReturnType<typeof surface>;
