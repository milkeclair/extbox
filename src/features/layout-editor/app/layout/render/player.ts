import type { Box } from "@web/geometry/snapshot";

function sameSize(
	first: Pick<Box, "width" | "height">,
	second: Pick<Box, "width" | "height">,
) {
	return (
		Math.abs(first.width - second.width) <= 1 &&
		Math.abs(first.height - second.height) <= 1
	);
}

// 動画と操作バーを含む同寸のラッパーだけを拡縮し、動画を含む記事全体には適用しない。
export function fitPlayer(node: HTMLElement, box: Partial<Box>) {
	if (!box.width && !box.height) {
		return;
	}

	const video = node.querySelector("video");

	if (!video) {
		return;
	}

	const original = node.getBoundingClientRect();
	const width = box.width ?? original.width;
	const height = box.height ?? original.height;

	if (
		!original.width ||
		!original.height ||
		sameSize(original, { width, height }) ||
		!sameSize(original, video.getBoundingClientRect())
	) {
		return;
	}

	const wrapper = [...node.children].find((child) => child.contains(video));

	if (
		!(wrapper instanceof HTMLElement) ||
		!sameSize(original, wrapper.getBoundingClientRect())
	) {
		return;
	}

	const factor = Math.min(width / original.width, height / original.height);
	const x = (width - original.width * factor) / 2;
	const y = (height - original.height * factor) / 2;

	return {
		wrapper,
		styles: {
			width: `${original.width}px`,
			height: `${original.height}px`,
			"max-width": "none",
			"max-height": "none",
			"transform-origin": "0 0",
			scale: String(factor),
			translate: `${x}px ${y}px`,
		},
	};
}
