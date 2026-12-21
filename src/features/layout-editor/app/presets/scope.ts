export function matchesScope(pattern: string, path: string) {
	const parts = pattern.split("*");

	if (parts.length === 1) {
		return path === pattern;
	}

	if (!path.startsWith(parts[0]) || !path.endsWith(parts.at(-1) ?? "")) {
		return false;
	}

	const cursor = { at: parts[0].length };

	for (const part of parts.slice(1, -1)) {
		const index = path.indexOf(part, cursor.at);

		if (index < 0) {
			return false;
		}

		cursor.at = index + part.length;
	}

	return cursor.at <= path.length - (parts.at(-1)?.length ?? 0);
}
