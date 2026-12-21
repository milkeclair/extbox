import { inline } from "@web/dom/style/inline";

export interface WidthRule {
	selector: string;
	scope?: { selector: string; page: string };
	width: number;
	excluded?: ReadonlySet<HTMLElement>;
}

function resize(node: HTMLElement, width: number) {
	const { set, restore } = inline(node);
	set("box-sizing", "border-box");
	set("min-width", "0");
	set("width", `${width}px`);
	set("max-width", "100%");
	set("height", "auto");
	set("min-height", "0");
	set("max-height", "none");
	set("transition-property", "none");

	return restore;
}

export function applyWidth(root: HTMLElement, rule: WidthRule) {
	const active = new Map<HTMLElement, () => void>();
	function update() {
		const matches = new Set(root.querySelectorAll(rule.selector));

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
