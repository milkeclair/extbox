import type { Box } from "../layout/geometry";

const moving = new WeakMap<HTMLElement, Animation>();

export function settle(
	element: HTMLElement,
	from: Box,
	to: Box,
	enabled: boolean,
) {
	moving.get(element)?.cancel();
	if (
		!enabled ||
		matchMedia("(prefers-reduced-motion: reduce)").matches ||
		!to.width ||
		!to.height
	)
		return;

	const dx = from.x - to.x;
	const dy = from.y - to.y;
	const distance = Math.hypot(dx, dy);
	if (
		distance < 1 &&
		Math.abs(from.width - to.width) + Math.abs(from.height - to.height) < 1
	)
		return;

	// 進行方向に伸ばし、体積を保つように直交方向を縮める。長距離でも跳ね返りを抑える。
	const alongX = Math.abs(dx) > Math.abs(dy);
	const strength = Math.min(0.085, distance / 3600);
	const bounce = Math.min(0.055, 18 / Math.max(distance, 1));
	const frame = (offset: number, remaining: number, stretch: number) => {
		const factor = 1 + strength * stretch;
		const sx =
			(1 + (from.width / to.width - 1) * remaining) *
			(alongX ? factor : 1 / factor);
		const sy =
			(1 + (from.height / to.height - 1) * remaining) *
			(alongX ? 1 / factor : factor);
		const x = dx + (from.width - to.width) / 2;
		const y = dy + (from.height - to.height) / 2;
		return {
			offset,
			transform: `translate(${x * remaining}px,${y * remaining}px) scale(${sx},${sy})`,
		};
	};
	const frames = [
		frame(0, 1, 0),
		frame(0.18, 0.63, 1),
		frame(0.45, 0.09, 0.28),
		frame(0.62, -bounce, -0.72),
		frame(0.81, 0.012, 0.22),
		frame(1, 0, 0),
	];
	const animation = element.animate(frames, {
		duration: Math.min(510, 330 + distance * 0.22),
		composite: "add",
		easing: "ease-in-out",
	});
	moving.set(element, animation);
	return animation;
}
