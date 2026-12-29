export function checkPlaylist(text: string) {
	const keys = text
		.split(/\r?\n/)
		.filter((line) => /^#EXT-X-(?:SESSION-)?KEY:/i.test(line));

	for (const key of keys) {
		const method = key.match(/\bMETHOD=([^,\s]+)/i)?.[1];
		const format = key.match(/\bKEYFORMAT="([^"]+)"/i)?.[1];

		if (
			(method !== "NONE" && method !== "AES-128") ||
			(format && format !== "identity")
		) {
			throw Error("保護された配信には対応していません");
		}
	}

	if (/^#EXT-X-GAP\s*$/m.test(text)) {
		throw Error("配信に欠落があります");
	}
}
