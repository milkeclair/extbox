export function matchesSite(patterns: string[] | undefined, url?: string) {
	if (!patterns?.length) return true;
	if (!url || !/^https?:/.test(url)) return false;
	const page = new URL(url);
	return patterns.some((pattern) => {
		const [scheme, host, ...parts] = pattern.split(/:\/\/|\//);
		if (!host || (scheme !== "*" && `${scheme}:` !== page.protocol))
			return false;
		if (
			host !== "*" &&
			host !== page.hostname &&
			!(
				host.startsWith("*.") &&
				(page.hostname === host.slice(2) ||
					page.hostname.endsWith(host.slice(1)))
			)
		)
			return false;
		const path = parts
			.join("/")
			.split("*")
			.map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
			.join(".*");
		return new RegExp(`^/${path}$`).test(page.pathname + page.search);
	});
}
