import css from "./surface.css" with { type: "text" };

export function surface() {
	const host = document.createElement("div");
	host.dataset.extbox = "layout-editor";
	host.style.cssText =
		"all:initial;position:fixed;inset:0;display:block;z-index:2147483647;pointer-events:none;color:#eef3ff;color-scheme:dark;font:14px/1.4 system-ui,sans-serif";
	const shadow = host.attachShadow({ mode: "closed" });
	const style = document.createElement("style");
	style.textContent = css;
	const layer = document.createElement("div");
	layer.id = "layer";
	layer.tabIndex = -1;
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
	const hints = document.createElement("div");
	hints.id = "hints";
	const frame = document.createElement("div");
	frame.id = "frame";
	frame.hidden = true;
	const tag = document.createElement("span");
	frame.append(tag);
	for (const edge of ["nw", "n", "ne", "e", "se", "s", "sw", "w"]) {
		const handle = document.createElement("i");
		handle.dataset.edge = edge;
		handle.style.left = edge.includes("w")
			? "0"
			: edge.includes("e")
				? "100%"
				: "50%";
		handle.style.top = edge.includes("n")
			? "0"
			: edge.includes("s")
				? "100%"
				: "50%";
		handle.style.cursor = `${edge}-resize`;
		frame.append(handle);
	}
	layer.append(hints, frame);
	shadow.append(style, layer, toolbar, panel, status);
	document.documentElement.append(host);
	layer.focus({ preventScroll: true });
	function say(text: string) {
		status.textContent = text;
	}
	function button(label: string, action: () => void, parent = toolbar) {
		const control = document.createElement("button");
		control.type = "button";
		control.textContent = label;
		control.onclick = action;
		parent.append(control);
		return control;
	}
	return { host, layer, toolbar, panel, frame, hints, tag, say, button };
}
export type Surface = ReturnType<typeof surface>;
