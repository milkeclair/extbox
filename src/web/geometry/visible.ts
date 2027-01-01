import { intersect } from "./intersect";

type Edges = Pick<DOMRect, "left" | "right" | "top" | "bottom">;

function clip(parent: HTMLElement, outer: Edges) {
	// body の overflow が画面に適用される場合、body 自体の高さが 0 でも子要素は見える。
	if (
		parent === document.body &&
		getComputedStyle(document.documentElement).overflow === "visible"
	) {
		return outer;
	}

	const style = getComputedStyle(parent);

	if (
		style.display === "contents" ||
		(style.overflowX === "visible" && style.overflowY === "visible")
	) {
		return outer;
	}

	const box = parent.getBoundingClientRect();
	const scaleX = box.width / (parent.offsetWidth || 1);
	const scaleY = box.height / (parent.offsetHeight || 1);
	const left = box.left + parent.clientLeft * scaleX;
	const top = box.top + parent.clientTop * scaleY;

	return intersect(outer, {
		left: style.overflowX === "visible" ? outer.left : left,
		right:
			style.overflowX === "visible"
				? outer.right
				: left + parent.clientWidth * scaleX,
		top: style.overflowY === "visible" ? outer.top : top,
		bottom:
			style.overflowY === "visible"
				? outer.bottom
				: top + parent.clientHeight * scaleY,
	});
}

// 同じ一覧の各項目で祖先の寸法を共有し、次の描画では測り直す。
export function visibleBounds() {
	const cache = new Map<HTMLElement, Edges | undefined>();
	const screen = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };

	function bounds(parent: HTMLElement | null): Edges | undefined {
		if (!parent || parent === document.documentElement) {
			return screen;
		}

		if (!cache.has(parent)) {
			const outer = bounds(parent.parentElement);
			cache.set(parent, outer && clip(parent, outer));
		}

		return cache.get(parent);
	}

	return (node: HTMLElement) => {
		const box = node.getBoundingClientRect();

		if (!intersect(screen, box)) {
			return;
		}

		const area = bounds(node.parentElement);
		const visible = area && intersect(area, box);

		if (visible) {
			return new DOMRect(
				visible.left,
				visible.top,
				visible.right - visible.left,
				visible.bottom - visible.top,
			);
		}
	};
}
