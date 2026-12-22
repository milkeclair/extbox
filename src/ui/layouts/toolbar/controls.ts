export function createControls(label: string) {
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

	return { toolbar, panel, status };
}
