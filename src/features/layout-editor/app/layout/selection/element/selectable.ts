const minWidth = 32;
const minHeight = 20;

export function selectable(rect: DOMRect) {
	return (
		rect.width >= minWidth &&
		rect.height >= minHeight &&
		(rect.width < innerWidth || rect.height < innerHeight)
	);
}
