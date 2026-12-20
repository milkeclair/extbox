function matchesHost(pattern: string, hostname: string) {
	if (pattern === "*" || pattern === hostname) {
		return true;
	}

	if (!pattern.startsWith("*.")) {
		return false;
	}

	const domain = pattern.slice(2);

	return hostname === domain || hostname.endsWith(`.${domain}`);
}

function matchesPath(pattern: string, path: string) {
	const expression = pattern
		.split("*")
		.map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
		.join(".*");

	return new RegExp(`^/${expression}$`).test(path);
}

export function matchesSite(patterns: string[] | undefined, url?: string) {
	if (!patterns?.length) {
		return true;
	}

	if (!url || !/^https?:/.test(url)) {
		return false;
	}

	const page = new URL(url);

	return patterns.some((pattern) => {
		const [scheme, host, ...parts] = pattern.split(/:\/\/|\//);

		if (!host || (scheme !== "*" && `${scheme}:` !== page.protocol)) {
			return false;
		}

		if (!matchesHost(host, page.hostname)) {
			return false;
		}

		return matchesPath(parts.join("/"), page.pathname + page.search);
	});
}
