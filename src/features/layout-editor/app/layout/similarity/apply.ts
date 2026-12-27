import { peers } from "@web/similarity/peers";
import { preserve } from "@web/structure/preserve";
import type { Shape } from "@web/structure/shape";
import { inline } from "@web/style/inline";
import { itemSize } from "../styles/itemSize";

export interface WidthRule {
	selector: string;
	structure?: Shape;
	scope?: { selector: string; page: string };
	width: number;
	excluded?: ReadonlySet<HTMLElement>;
}

function resize(node: HTMLElement, width: number) {
	const release = preserve(node);
	const { set, restore } = inline(node);
	itemSize(width, set);

	return () => {
		release();
		restore();
	};
}

export function applyWidth(root: HTMLElement, rule: WidthRule) {
	const active = new Map<HTMLElement, () => void>();
	function update() {
		const matches = new Set(peers(root, rule));

		for (const [node, restore] of active) {
			if (!matches.has(node)) {
				restore();
				active.delete(node);
			}
		}

		for (const node of matches) {
			if (
				node instanceof HTMLElement &&
				!active.has(node) &&
				!rule.excluded?.has(node)
			) {
				active.set(node, resize(node, rule.width));
			}
		}
	}

	update();
	const observer = new MutationObserver(update);
	observer.observe(root, { childList: true, subtree: true });

	return () => {
		observer.disconnect();

		for (const restore of active.values()) {
			restore();
		}
	};
}
