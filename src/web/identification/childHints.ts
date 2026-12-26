import { ancestors } from "@web/traversal/ancestors";

const markerLimit = 12;

export function* childHints(
	node: HTMLElement,
	read: (node: Element) => Iterable<string>,
) {
	const children = node.querySelectorAll(
		"button,a,[role],[aria-label],[title],[data-testid],[data-action],input,select,textarea",
	);
	const extras: string[] = [];

	// 同じ操作に別名が複数ある場合も、別の操作を先に候補にする。
	for (const child of Array.from(children).slice(0, markerLimit)) {
		const values = [...read(child)];

		if (!values.length) {
			continue;
		}

		const tags = [child.localName];

		for (const parent of ancestors(child.parentElement ?? undefined)) {
			if (parent === node) {
				break;
			}

			tags.unshift(parent.localName);
		}

		const [first, ...rest] = values.map(
			(marker) => `${node.localName}:has(> ${tags.join(" > ")}${marker})`,
		);

		if (first) {
			yield first;
			extras.push(...rest);
		}
	}

	yield* extras;
}
