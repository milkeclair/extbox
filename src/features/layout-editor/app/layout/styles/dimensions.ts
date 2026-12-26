import type { Box } from "@web/geometry/snapshot";

export function dimensions(
	patch: Partial<Box>,
	set: (name: string, value: string) => void,
) {
	if (patch.width || patch.height) {
		set("box-sizing", "border-box");
	}

	for (const dim of ["width", "height"] as const) {
		const value = patch[dim];

		if (value && Number.isFinite(value) && value > 0) {
			set(dim, `${value}px`);
			set(`min-${dim}`, "0");
			set(`max-${dim}`, "none");
		}
	}

	if (patch.width) {
		set("flex-grow", "0");
		set("flex-shrink", "0");
		set("flex-basis", "auto");
	}
}
