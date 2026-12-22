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
function independent(node: HTMLElement) {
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
			(overlapY <= 1 && overlapX >= blockWidth && other.height >= blockHeight)
		);
	});
}

export function elementCandidates(path: HTMLElement[]) {
	const link = path.findIndex((node) =>
		node.matches(":is(nav, [role=navigation]) :is(a[href], [role=link])"),
	);

	if (link >= 0) {
		return { path, index: link };
	}

	const block = path.findIndex(independent);
	const panel = path.findIndex(
		(node) =>
			node.parentElement &&
			/grid|flex/.test(getComputedStyle(node.parentElement).display),
	);

	return { path, index: block >= 0 ? block : Math.max(0, panel) };
}
