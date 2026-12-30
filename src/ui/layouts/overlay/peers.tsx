import { elementKey } from "@ui/layouts/overlay/elementKey";
import { visibleBounds } from "@web/geometry/visible";
import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import { Handles } from "./Handles";

export function peerFrames(
	surface: HTMLElement,
	render: (content: ReactNode) => void,
) {
	const nodes = new WeakMap<Element, HTMLElement>();

	flushSync(() => render([]));
	surface.focus({ preventScroll: true });

	function register(item: HTMLElement) {
		return (frame: HTMLDivElement | null) => {
			if (frame) {
				nodes.set(frame, item);
			}
		};
	}

	function draw(items: HTMLElement[], excluded: ReadonlySet<HTMLElement>) {
		const visible = visibleBounds();
		const frames = items.map((item) => {
			const box = visible(item);

			if (!box) {
				return null;
			}

			const original = item.getBoundingClientRect();
			const middle =
				(Math.min(innerHeight, box.bottom) + Math.max(0, box.top)) / 2 - box.y;
			const style = {
				left: box.x,
				top: box.y,
				width: box.width,
				height: box.height,
				"--middle": `${middle}px`,
			};

			return (
				<div
					key={elementKey(item)}
					ref={register(item)}
					className={excluded.has(item) ? "excluded" : undefined}
					style={style}
				>
					{!excluded.has(item) && <Handles edges={edges(box, original)} />}
				</div>
			);
		});

		render(frames);
	}

	function hit(target: EventTarget | null) {
		if (target instanceof HTMLElement) {
			const node = nodes.get(target.closest("#peers > div") ?? target);

			return { node, edge: target.dataset.edge };
		}
	}

	return { surface, draw, hit, remove: () => render(null) };
}

function edges(box: DOMRect, original: DOMRect) {
	const handles = [];

	if (box.left === original.left) {
		handles.push("w");
	}

	if (box.right === original.right) {
		handles.push("e");
	}

	return handles;
}
