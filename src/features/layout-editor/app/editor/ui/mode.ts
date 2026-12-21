export type Mode = "column" | "row";

export interface Scope {
	element: HTMLElement;
	mode: Mode | undefined;
}
export function trackMode(element: HTMLElement): Scope {
	return {
		element,
		get mode() {
			const axis = element.dataset.axis;

			return axis === "column" || axis === "row" ? axis : undefined;
		},
	};
}
