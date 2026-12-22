export type Mode = "column" | "row";

export interface Scope {
	element: HTMLElement;
	free: boolean;
	mode: Mode | undefined;
}
export function trackMode(element: HTMLElement): Scope {
	return {
		element,
		get free() {
			return element.dataset.free === "true";
		},
		get mode() {
			const axis = element.dataset.axis;

			return axis === "column" || axis === "row" ? axis : undefined;
		},
	};
}
