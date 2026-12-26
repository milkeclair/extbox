export function pathPart(part: string) {
	try {
		return decodeURIComponent(part)
			.replace(/^@/, "")
			.normalize("NFKC")
			.toLowerCase();
	} catch {
		return part.toLowerCase();
	}
}
