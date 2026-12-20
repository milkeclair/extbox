// 大きなラッパーより、隣に独立したカラムがあるブロックを優先する。
function column(node: HTMLElement, box: DOMRect) {
	if (box.width < 120 || box.height < innerHeight * 0.24) {
		return false;
	}
	return [node.previousElementSibling, node.nextElementSibling].some(
		(sibling) => {
			if (!sibling) {
				return false;
			}
			const other = sibling.getBoundingClientRect();
			return (
				other.width >= 120 &&
				(other.right <= box.left + 1 || other.left >= box.right - 1) &&
				Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top) >=
					innerHeight * 0.24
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
		box.width >= 160 &&
		box.height >= 180;
	const semantic = node.matches(
		"main,aside,nav,section,article,header,footer,video,iframe,[role=main],[role=complementary],[role=navigation],[role=region]",
	);
	const panel = parent && /grid|flex/.test(getComputedStyle(parent).display);
	const scroll =
		/auto|scroll/.test(style.overflowY) &&
		node.scrollHeight > node.clientHeight;
	return (
		(discussion ? 20 : 0) +
		Math.min(area, 0.3) * 10 +
		(sideBySide ? 9 : 0) +
		(semantic ? 2 : 0) +
		(panel ? 1.7 : 0) +
		(scroll ? 1 : 0) -
		(!sideBySide && (area > 0.82 || box.height > innerHeight * 2) ? 6 : 0)
	);
}

export function detect(
	x: number,
	y: number,
	host: HTMLElement,
	ignore: HTMLElement[] = [],
) {
	const first = document
		.elementsFromPoint(x, y)
		.find((el) => el !== host && !ignore.some((n) => n.contains(el)));
	const path: HTMLElement[] = [];
	for (
		const cursor = { node: first };
		cursor.node &&
		cursor.node !== document.body &&
		cursor.node !== document.documentElement;
		cursor.node = cursor.node.parentElement ?? undefined
	) {
		const node = cursor.node;
		if (
			!(node instanceof HTMLElement) ||
			ignore.some((n) => node.contains(n))
		) {
			continue;
		}
		const rect = node.getBoundingClientRect();
		if (rect.width < 32 || rect.height < 20 || rect.width > innerWidth * 2.5) {
			continue;
		}
		path.push(node);
	}
	const scores = path.map(score);
	return { path, index: scores.indexOf(Math.max(...scores)) };
}
