export type Mode = "column" | "row";

export function trackMode(host: HTMLElement) {
	const axis = host.dataset.axis;

	return axis === "column" || axis === "row" ? axis : undefined;
}
