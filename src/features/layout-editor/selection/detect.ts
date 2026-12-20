import { ancestors } from "./ancestors";

const minWidth = 32;
const minHeight = 20;
const blockWidth = 120;
const blockHeight = 100;

function adjacent(
	node: HTMLElement,
	direction: "previousElementSibling" | "nextElementSibling",
) {
	const cursor = { node: node[direction] };

	while (cursor.node) {
		const rect = cursor.node.getBoundingClientRect();

		if (rect.width > 1 && rect.height > 1) {
			return cursor.node;
		}

		cursor.node = cursor.node[direction];
	}
}

// 子要素が密集するページでは、独立した行や列を形成する最も内側の枠を選ぶ。
function independent(node: HTMLElement, mode: "column" | "block") {
	const box = node.getBoundingClientRect();

	if (box.width < blockWidth || box.height < blockHeight) {
		return false;
	}

	return [
		adjacent(node, "previousElementSibling"),
		adjacent(node, "nextElementSibling"),
	].some((sibling) => {
		if (!sibling) {
			return false;
		}

		const other = sibling.getBoundingClientRect();
		const overlapX =
			Math.min(box.right, other.right) - Math.max(box.left, other.left);
		const overlapY =
			Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top);

		return (
			(overlapX <= 1 && overlapY >= blockHeight && other.width >= blockWidth) ||
			(mode === "block" &&
				overlapY <= 1 &&
				overlapX >= blockWidth &&
				other.height >= blockHeight)
		);
	});
}

interface DetectOptions {
	x: number;
	y: number;
	host: HTMLElement;
	ignore?: HTMLElement[];
	columns?: boolean;
}

export function detect({
	x,
	y,
	host,
	ignore = [],
	columns = false,
}: DetectOptions) {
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
			(rect.width >= innerWidth && rect.height >= innerHeight)
		) {
			continue;
		}

		path.push(node);
	}

	if (columns) {
		return {
			path,
			index: path.findIndex((node) => independent(node, "column")),
		};
	}

	const block = path.findIndex((node) => independent(node, "block"));
	const panel = path.findIndex(
		(node) =>
			node.parentElement &&
			/grid|flex/.test(getComputedStyle(node.parentElement).display),
	);

	return { path, index: block >= 0 ? block : Math.max(0, panel) };
}
