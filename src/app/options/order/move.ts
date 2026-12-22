export function move<T>(
	items: T[],
	{ from, to }: { from: number; to: number },
) {
	if (
		from === to ||
		from < 0 ||
		to < 0 ||
		from >= items.length ||
		to >= items.length
	) {
		return items;
	}

	const result = items.slice();
	result.splice(from, 1);
	result.splice(to, 0, items[from]);

	return result;
}
