const tracked = [
	"cookie",
	"authorization",
	"referer",
	"origin",
	"range",
] as const;

export function headerFlags(headers?: browser.webRequest.HttpHeaders) {
	if (!headers) {
		return;
	}

	const names = new Set(headers.map(({ name }) => name.toLowerCase()));

	return tracked.filter((name) => names.has(name));
}
