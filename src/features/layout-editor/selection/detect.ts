import { ancestors } from "./ancestors";

const columnWidth = 120;
const columnRatio = 0.24;
const chatWidth = 160;
const chatHeight = 180;

const areaLimit = 0.82;
const areaCap = 0.3;
const minWidth = 32;
const maxWidthRatio = 2.5;
const minHeight = 20;

const weights = {
	discussion: 20,
	area: 10,
	column: 9,
	semantic: 2,
	panel: 1.7,
	scroll: 1,
	wrapper: 6,
};

// 大きなラッパーより、隣に独立したカラムがあるブロックを優先する。
function column(node: HTMLElement, box: DOMRect) {
	if (box.width < columnWidth || box.height < innerHeight * columnRatio) {
		return false;
	}

	return [node.previousElementSibling, node.nextElementSibling].some(
		(sibling) => {
			if (!sibling) {
				return false;
			}

			const other = sibling.getBoundingClientRect();

			return (
				other.width >= columnWidth &&
				(other.right <= box.left + 1 || other.left >= box.right - 1) &&
				Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top) >=
					innerHeight * columnRatio
			);
		},
	);
}

function score(node: HTMLElement) {
	const box = node.getBoundingClientRect();
	const area =
		(box.width * Math.min(box.height, innerHeight)) /
		(innerWidth * innerHeight);
	const style = getComputedStyle(node);
	const parent = node.parentElement;

	const sideBySide = column(node, box);
	const discussion =
		node.matches("#comments, #chat, [role=log], [data-testid=comments]") &&
		box.width >= chatWidth &&
		box.height >= chatHeight;
	const semantic = node.matches(
		"main,aside,nav,section,article,header,footer,video,iframe,[role=main],[role=complementary],[role=navigation],[role=region]",
	);
	const panel = parent && /grid|flex/.test(getComputedStyle(parent).display);

	const scroll =
		/auto|scroll/.test(style.overflowY) &&
		node.scrollHeight > node.clientHeight;

	return (
		(discussion ? weights.discussion : 0) +
		Math.min(area, areaCap) * weights.area +
		(sideBySide ? weights.column : 0) +
		(semantic ? weights.semantic : 0) +
		(panel ? weights.panel : 0) +
		(scroll ? weights.scroll : 0) -
		(!sideBySide && (area > areaLimit || box.height > innerHeight * 2)
			? weights.wrapper
			: 0)
	);
}

interface DetectOptions {
	x: number;
	y: number;
	host: HTMLElement;
	ignore?: HTMLElement[];
}

export function detect({ x, y, host, ignore = [] }: DetectOptions) {
	const first = document
		.elementsFromPoint(x, y)
		.find(
			(el) => el !== host && !ignore.some((ignored) => ignored.contains(el)),
		);
	const path: HTMLElement[] = [];

	for (const node of ancestors(first)) {
		if (ignore.some((ignored) => node.contains(ignored))) {
			continue;
		}

		const rect = node.getBoundingClientRect();

		if (
			rect.width < minWidth ||
			rect.height < minHeight ||
			rect.width > innerWidth * maxWidthRatio
		) {
			continue;
		}

		path.push(node);
	}

	const scores = path.map(score);

	return { path, index: scores.indexOf(Math.max(...scores)) };
}
