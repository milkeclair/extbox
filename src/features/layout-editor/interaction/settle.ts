import type { Box } from "../layout/geometry";

interface FrameOptions {
	offset: number;
	remaining: number;
	stretch: number;
}

interface SettleOptions {
	element: HTMLElement;
	from: Box;
	to: Box;
}

export function settle({ element, from, to }: SettleOptions) {
	if (
		matchMedia("(prefers-reduced-motion: reduce)").matches ||
		!to.width ||
		!to.height
	) {
		return;
	}

	const dx = from.x - to.x;
	const dy = from.y - to.y;
	const distance = Math.hypot(dx, dy);
	if (
		distance < 1 &&
		Math.abs(from.width - to.width) + Math.abs(from.height - to.height) < 1
	) {
		return;
	}

	// 進行方向に伸ばし、体積を保つように直交方向を縮める。長距離でも跳ね返りを抑える。
	const alongX = Math.abs(dx) > Math.abs(dy);
	const strength = Math.min(0.085, distance / 3600);
	const bounce = Math.min(0.055, 18 / Math.max(distance, 1));
	const frame = ({ offset, remaining, stretch }: FrameOptions) => {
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
		frame({ offset: 0, remaining: 1, stretch: 0 }),
		frame({ offset: 0.18, remaining: 0.63, stretch: 1 }),
		frame({ offset: 0.45, remaining: 0.09, stretch: 0.28 }),
		frame({ offset: 0.62, remaining: -bounce, stretch: -0.72 }),
		frame({ offset: 0.81, remaining: 0.012, stretch: 0.22 }),
		frame({ offset: 1, remaining: 0, stretch: 0 }),
	];
	const animation = element.animate(frames, {
		duration: Math.min(510, 330 + distance * 0.22),
		composite: "add",
		easing: "ease-in-out",
	});

	return animation;
}
