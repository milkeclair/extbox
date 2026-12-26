import { attachGrip } from "./grip";

export function createControls(label: string, signal: AbortSignal) {
	const toolbar = document.createElement("div");
	toolbar.id = "bar";
	toolbar.setAttribute("role", "toolbar");
	toolbar.setAttribute("aria-label", label);
	const status = document.createElement("div");
	status.id = "status";
	status.role = "status";
	const panel = document.createElement("div");
	panel.id = "panel";
	panel.hidden = true;

	const tools = document.createElement("div");
	tools.id = "tools";
	toolbar.append(tools);
	const fit = attachGrip(toolbar, signal);

	// 折り返しで変わるバーの高さだけをパネルの余白に反映する。
	const resize = new ResizeObserver(() => {
		fit();
		panel.style.setProperty("--bar-height", `${toolbar.offsetHeight}px`);
	});
	resize.observe(toolbar);
	signal.addEventListener("abort", () => resize.disconnect());

	return { toolbar, tools, panel, status };
}
