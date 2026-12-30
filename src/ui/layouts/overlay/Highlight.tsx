import { visibleBounds } from "@web/geometry/visible";
import { useLayoutEffect, useState } from "react";
import { elementKey } from "./elementKey";

function measure(items: HTMLElement[]) {
	const visible = visibleBounds();

	return items.flatMap((item) => {
		const box = visible(item);

		if (!box) {
			return [];
		}

		const { x, y, width, height } = box;

		return [
			{ key: elementKey(item), style: { left: x, top: y, width, height } },
		];
	});
}

function observe(items: HTMLElement[], draw: () => void) {
	const controller = new AbortController();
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

	for (const node of items) {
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
	};
}

export function Highlight({
	items,
	container,
}: {
	items: () => HTMLElement[];
	container?: HTMLElement;
}) {
	const [boxes, setBoxes] = useState<ReturnType<typeof measure>>([]);

	useLayoutEffect(() => {
		function draw() {
			setBoxes(measure(items()));
		}

		const watching = { stop: observe(items(), draw) };
		draw();

		const changes = new MutationObserver(() => {
			watching.stop();
			watching.stop = observe(items(), draw);
			draw();
		});

		if (container) {
			changes.observe(container, { childList: true });
		}

		return () => {
			changes.disconnect();
			watching.stop();
		};
	}, [items, container]);

	return (
		<div className="highlight">
			{boxes.map(({ key, style }) => (
				<div className="mark" key={key} style={style} />
			))}
		</div>
	);
}
