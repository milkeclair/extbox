export function itemSize(
	width: number,
	set: (name: string, value: string) => void,
) {
	set("box-sizing", "border-box");
	set("min-width", "0");
	set("width", `${width}px`);
	set("max-width", "100%");
	set("height", "auto");
	set("min-height", "0");
	set("max-height", "none");
	set("transition-property", "none");
}
