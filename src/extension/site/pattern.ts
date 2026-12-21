export function sitePattern(url: Pick<URL, "protocol" | "hostname">) {
	return `${url.protocol}//${url.hostname}/*`;
}
