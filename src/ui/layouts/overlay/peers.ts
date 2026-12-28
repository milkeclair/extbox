import { visibleBounds } from "@web/geometry/visible";
import { addHandles } from "./handles";
import css from "./peers.css" with { type: "text" };

export function peerFrames(layer: HTMLElement) {
	const surface = document.createElement("div");
	surface.id = "peers";
	surface.tabIndex = -1;
	const styles = document.createElement("style");
	styles.textContent = css;
	layer.before(styles);
	layer.after(surface);
	surface.focus({ preventScroll: true });
	const nodes = new Map<Element, HTMLElement>();

	function draw(items: HTMLElement[], excluded: ReadonlySet<HTMLElement>) {
		const frames = [];
		nodes.clear();

		const visible = visibleBounds();

		for (const item of items) {
			const box = visible(item);

			if (!box) {
				continue;
			}

			const frame = document.createElement("div");
			nodes.set(frame, item);
			drawFrame(frame, {
				box,
				excluded: excluded.has(item),
				original: item.getBoundingClientRect(),
			});

			frames.push(frame);
		}

		surface.replaceChildren(...frames);
	}

	function hit(target: EventTarget | null) {
		if (target instanceof HTMLElement) {
			const edge = target.dataset.edge;
			const node = nodes.get(target.closest("#peers > div") ?? target);

			return { node, edge };
		}
	}

	return {
		surface,
		draw,
		hit,
		remove() {
			surface.remove();
			styles.remove();
		},
	};
}

function drawFrame(
	frame: HTMLElement,
	{
		box,
		excluded,
		original,
	}: { box: DOMRect; excluded: boolean; original: DOMRect },
) {
	Object.assign(frame.style, {
		left: `${box.x}px`,
		top: `${box.y}px`,
		width: `${box.width}px`,
		height: `${box.height}px`,
	});

	if (excluded) {
		frame.className = "excluded";
	} else {
		const middle =
			(Math.min(innerHeight, box.bottom) + Math.max(0, box.top)) / 2 - box.y;
		frame.style.setProperty("--middle", `${middle}px`);
		const edges = [];

		if (box.left === original.left) {
			edges.push("w");
		}

		if (box.right === original.right) {
			edges.push("e");
		}

		addHandles(frame, edges);
	}
}
