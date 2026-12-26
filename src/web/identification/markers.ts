import { stable } from "./stable";

function destination(node: Pick<Element, "getAttribute">, pathname: string) {
	const href = node.getAttribute("href");
	const path = href?.split(/[?#]/, 1)[0];

	// クエリやフラグメントを保存せず、同じパスの別項目があれば一意性の検査で除く。
	if (
		!path ||
		!/^\/(?:[a-zA-Z][a-zA-Z0-9_-]*\/)*[a-zA-Z0-9_-]*$/.test(path) ||
		!stable(path, pathname)
	) {
		return;
	}

	return `:is([href="${path}"],[href^="${path}?"],[href^="${path}#"])`;
}

export function* markers(
	node: Pick<Element, "getAttribute">,
	pathname = location.pathname,
) {
	const path = destination(node, pathname);

	if (path) {
		yield path;
	}

	for (const name of ["aria-label", "title"]) {
		const label = node.getAttribute(name);

		if (
			label &&
			stable(label, pathname) &&
			/^[\p{L}][\p{L}\p{M} _-]{0,55}$/u.test(label)
		) {
			yield `[${name}="${label}"]`;
		}
	}
}
