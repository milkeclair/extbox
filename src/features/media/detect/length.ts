export function fileBytes(status: number, headers: Headers) {
	const full = 200;
	const partial = 206;
	const total = headers
		.get("content-range")
		?.match(/^bytes \d+-\d+\/(\d+)$/i)?.[1];
	const length = status === partial ? total : headers.get("content-length");
	const bytes = Number(length);

	if (
		(status === full || status === partial) &&
		!headers.has("content-encoding") &&
		Number.isSafeInteger(bytes) &&
		bytes > 0
	) {
		return bytes;
	}
}
