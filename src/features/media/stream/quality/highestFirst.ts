interface Quality {
	width: number;
	height: number;
	rate: number;
}

function pixels({ width, height }: Quality) {
	return width * height || height || width;
}

export function highestFirst(left: Quality, right: Quality) {
	return pixels(right) - pixels(left) || right.rate - left.rate;
}
