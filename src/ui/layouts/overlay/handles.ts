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

export function addHandles(
	frame: HTMLElement,
	edges = ["nw", "n", "ne", "e", "se", "s", "sw", "w"],
) {
	for (const edge of edges) {
		const handle = document.createElement("i");
		handle.dataset.edge = edge;
		handle.style.left = position({ edge, start: "w", end: "e" });
		handle.style.top = position({ edge, start: "n", end: "s" });
		handle.style.cursor = `${edge}-resize`;
		frame.append(handle);
	}
}
