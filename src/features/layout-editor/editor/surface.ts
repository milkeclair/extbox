import { controls } from "@ui/dom/controls";
import css from "./surface.css" with { type: "text" };

interface ButtonOptions {
	label: string;
	action: () => void;
	parent?: HTMLElement;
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

	return { layer, hints, frame, tag };
}

function createControls() {
	const toolbar = document.createElement("div");
	toolbar.id = "bar";
	toolbar.setAttribute("role", "toolbar");
	toolbar.setAttribute("aria-label", "レイアウト編集");
	const status = document.createElement("div");
	status.id = "status";
	status.role = "status";
	const panel = document.createElement("div");
	panel.id = "panel";
	panel.hidden = true;

	return { toolbar, panel, status };
}

export function surface() {
	const host = document.createElement("div");
	host.dataset.extbox = "layout-editor";
	host.style.cssText =
		"all:initial;position:fixed;inset:0;display:block;z-index:2147483647;pointer-events:none;color:#eef3ff;color-scheme:dark;font:14px/1.4 system-ui,sans-serif";
	const shadow = host.attachShadow({ mode: "closed" });
	const style = document.createElement("style");
	style.textContent = css;

	const { layer, hints, frame, tag } = createLayer();
	const { toolbar, panel, status } = createControls();
	shadow.append(style, layer, toolbar, panel, status);
	document.documentElement.append(host);
	layer.focus({ preventScroll: true });
	function say(text: string) {
		status.textContent = text;
	}

	function button({ label, action, parent = toolbar }: ButtonOptions) {
		const control = controls.button({ label, action });
		parent.append(control);

		return control;
	}

	return { host, layer, toolbar, panel, frame, hints, tag, say, button };
}
export type Surface = ReturnType<typeof surface>;

interface PositionOptions {
	edge: string;
	start: string;
	end: string;
}

function position({ edge, start, end }: PositionOptions) {
	if (edge.includes(start)) {
		return "0";
	}

	return edge.includes(end) ? "100%" : "50%";
}

function addHandles(frame: HTMLElement) {
	for (const edge of ["nw", "n", "ne", "e", "se", "s", "sw", "w"]) {
		const handle = document.createElement("i");
		handle.dataset.edge = edge;
		handle.style.left = position({ edge, start: "w", end: "e" });
		handle.style.top =
			edge === "e" || edge === "w"
				? "var(--middle)"
				: position({ edge, start: "n", end: "s" });
		handle.style.cursor = `${edge}-resize`;
		frame.append(handle);
	}
}
