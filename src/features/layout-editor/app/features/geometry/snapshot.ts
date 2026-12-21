export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

// DOMRect の座標はプロトタイプ上にあるので、展開の前に値を取り出す。
export function snapshot({ x, y, width, height }: Box): Box {
	return { x, y, width, height };
}
