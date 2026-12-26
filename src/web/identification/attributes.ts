import { stable } from "./stable";

// 役割を表す属性だけを候補にし、任意の data 属性の値は記録しない。
const functional =
	/^data-(?:[a-z]+-)*(?:testid|test-id|test|action|target|selector|command|control|component|hook|qa|cy)$/;
const identifier = /^[a-zA-Z][a-zA-Z0-9_-]{0,55}$/;

export function* attributes(
	node: { attributes: Iterable<Pick<Attr, "name" | "value">> },
	pathname = location.pathname,
) {
	for (const attribute of node.attributes) {
		const { name, value } = attribute;

		if (
			functional.test(name) &&
			identifier.test(value) &&
			stable(value, pathname)
		) {
			yield `[${name}="${value}"]`;
		}
	}
}
