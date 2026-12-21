export function progress() {
	const ns = "http://www.w3.org/2000/svg";
	const svg = document.createElementNS(ns, "svg");
	svg.setAttribute("viewBox", "0 0 24 24");
	const circle = document.createElementNS(ns, "circle");
	circle.setAttribute("cx", "12");
	circle.setAttribute("cy", "12");
	circle.setAttribute("r", "10");
	circle.setAttribute("pathLength", "1");
	svg.append(circle);

	return svg;
}
