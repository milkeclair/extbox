const minSubstring = 3;

function pathPart(part: string) {
	try {
		return decodeURIComponent(part)
			.replace(/^@/, "")
			.normalize("NFKC")
			.toLowerCase();
	} catch {
		return part.toLowerCase();
	}
}

export function stable(value: string, pathname = location.pathname) {
	const text = value.normalize("NFKC").toLowerCase();

	if (/\d{5}|[a-f0-9]{12}|[a-f0-9]{8}-[a-f0-9]{4}-/.test(text)) {
		return false;
	}

	return !pathname
		.split("/")
		.filter(Boolean)
		.map(pathPart)
		.some((part) =>
			part.length >= minSubstring
				? text.includes(part)
				: text.split(/[^\p{L}\p{N}]+/u).includes(part),
		);
}
