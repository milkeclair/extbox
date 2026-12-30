import { elementKey } from "@ui/layouts/overlay/elementKey";
import { visibleBounds } from "@web/geometry/visible";
import type { Surface } from "./components/surface";

export function highlight(
	display: Surface["display"],
	items: () => HTMLElement[],
) {
	const controller = new AbortController();

	function draw() {
		const visible = visibleBounds();
		display(
			"preview",
			<div id="layerPreview">
				{items().map((item) => {
					const rect = visible(item);

					if (!rect) {
						return null;
					}

					const { x, y, width, height } = rect;

					return (
						<div
							key={elementKey(item)}
							style={{ left: x, top: y, width, height }}
						/>
					);
				})}
			</div>,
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
		display("preview", null);
	};
}
