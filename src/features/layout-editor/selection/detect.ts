function score(node: HTMLElement) {
	const box = node.getBoundingClientRect();
	const area = (box.width * box.height) / (innerWidth * innerHeight);
	const style = getComputedStyle(node);
	const parent = node.parentElement;
	const semantic = node.matches(
		"main,aside,nav,section,article,header,footer,video,iframe,[role=main],[role=complementary],[role=navigation],[role=region]",
	);
	const panel = parent && /grid|flex/.test(getComputedStyle(parent).display);
	const scroll =
		/auto|scroll/.test(style.overflowY) &&
		node.scrollHeight > node.clientHeight;
	return (
		Math.min(area, 0.3) * 12 +
		(semantic ? 2 : 0) +
		(panel ? 1.7 : 0) +
		(scroll ? 1 : 0) -
		(area > 0.82 ? 6 : 0)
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
		if (!(node instanceof HTMLElement) || ignore.some((n) => node.contains(n)))
			continue;
		const rect = node.getBoundingClientRect();
		if (
			rect.width < 32 ||
			rect.height < 20 ||
			rect.width * rect.height > innerWidth * innerHeight * 2.5
		)
			continue;
		path.push(node);
	}
	const scores = path.map(score);
	return { path, index: scores.indexOf(Math.max(...scores)) };
}
