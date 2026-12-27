import outline from "@ui/layouts/overlay/outline.css" with { type: "text" };
import css from "@ui/layouts/overlay/surface.css" with { type: "text" };
import tokens from "@ui/styles/tokens/base.css" with { type: "text" };
import mobile from "./mobile.css" with { type: "text" };
import stepper from "./stepper.css" with { type: "text" };
export function createHost(id: string) {
	const host = document.createElement("div");
	host.dataset.extbox = id;
	host.style.cssText =
		"all:initial;position:fixed;inset:0;display:block;z-index:2147483647;pointer-events:none;color:var(--text);color-scheme:dark;font:14px/1.4 system-ui,sans-serif";
	const shadow = host.attachShadow({ mode: "closed" });
	const style = document.createElement("style");
	style.textContent = tokens + stepper + css + outline + mobile;

	shadow.append(style);

	return { host, shadow };
}
