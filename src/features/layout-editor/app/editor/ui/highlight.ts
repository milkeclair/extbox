import { visibleBounds } from "@web/geometry/visible";

export function highlight(layer: HTMLElement, items: () => HTMLElement[]) {
	const overlay = document.createElement("div");
	overlay.id = "layerPreview";
	layer.append(overlay);
	const controller = new AbortController();

	function draw() {
		const visible = visibleBounds();
		const boxes = items().flatMap((item) => visible(item) ?? []);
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
	const observed = new Set<HTMLElement>();
	const positions = new MutationObserver(draw);

	function watch(item: HTMLElement | null) {
		if (!item || observed.has(item)) {
			return;
		}

		observed.add(item);
		size.observe(item);
		positions.observe(item, {
			attributes: true,
			attributeFilter: ["style", "class"],
		});
		watch(item.parentElement);
	}

	for (const node of items()) {
		watch(node);
	}

	for (const event of ["scroll", "resize"]) {
		window.addEventListener(event, draw, {
			capture: true,
			signal: controller.signal,
		});
	}

	return () => {
		positions.disconnect();
		size.disconnect();
		controller.abort();
		overlay.remove();
	};
}
