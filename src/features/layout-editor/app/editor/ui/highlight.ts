export function highlight(layer: HTMLElement, items: () => HTMLElement[]) {
	const overlay = document.createElement("div");
	overlay.id = "layerPreview";
	layer.append(overlay);
	const controller = new AbortController();

	function draw() {
		const boxes = items()
			.filter((node) => node.getClientRects().length)
			.map((node) => node.getBoundingClientRect())
			.filter(
				(box) =>
					box.bottom > 0 &&
					box.top < innerHeight &&
					box.right > 0 &&
					box.left < innerWidth,
			);
		overlay.replaceChildren(
			...boxes.map(({ x, y, width, height }) => {
				const mark = document.createElement("div");
				Object.assign(mark.style, {
					left: `${x}px`,
					top: `${y}px`,
					width: `${width}px`,
					height: `${height}px`,
				});

				return mark;
			}),
		);
	}
	draw();
	const size = new ResizeObserver(draw);

	for (const node of items()) {
		size.observe(node);
	}

	for (const event of ["scroll", "resize"]) {
		window.addEventListener(event, draw, {
			capture: true,
			signal: controller.signal,
		});
	}

	return () => {
		size.disconnect();
		controller.abort();
		overlay.remove();
	};
}
