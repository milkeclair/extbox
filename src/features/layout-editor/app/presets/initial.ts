import { tileLeaves } from "../layout/flow/arrange";
import { dimensions } from "../layout/styles/dimensions";
import { itemSize } from "../layout/styles/itemSize";
import type { Preset } from "./snapshot/capture";

type Entry = Preset["entries"][number];

function rule(sheet: CSSStyleSheet, selector: string) {
	const index = sheet.insertRule(":not(*) {}", sheet.cssRules.length);
	const style = sheet.cssRules[index];

	if (!(style instanceof CSSStyleRule)) {
		throw Error("初期スタイルを作成できません");
	}

	// 保存データを CSS 本文に埋め込まず、セレクターと値を別々に設定する。
	style.selectorText = selector;

	return (name: string, value: string) =>
		style.style.setProperty(name, value, "important");
}

function add(sheet: CSSStyleSheet, { selector, patch }: Entry) {
	const root = `body :is(${selector})`;
	const set = rule(sheet, root);
	set("transition-property", "none");
	dimensions(patch, set);

	if (patch.hidden) {
		set("display", "none");
	}

	const { x = 0, y = 0 } = patch;

	if (patch.free && Number.isFinite(x) && Number.isFinite(y)) {
		set("translate", `${x}px ${y}px`);
	}

	for (const item of patch.widths ?? []) {
		if (Number.isFinite(item.width) && item.width > 0) {
			const target = item.selector.replace(/^:scope > /, "> ");
			itemSize(item.width, rule(sheet, `${root} ${target}`));
		}
	}
}

export function initialStyles(entries: Preset["entries"]) {
	const linked = new Set(
		entries.flatMap(({ patch }) =>
			patch.flow === undefined ? [] : tileLeaves(patch.flow),
		),
	);
	const pending = new Map<string, CSSStyleSheet>();

	for (const [index, entry] of entries.entries()) {
		const { selector, patch } = entry;

		if (
			patch.widths?.some((item) => item.structure) ||
			entry.shape ||
			entry.alternatives ||
			patch.group ||
			patch.flow !== undefined ||
			linked.has(index) ||
			document.querySelector(selector)
		) {
			continue;
		}

		const sheet = new CSSStyleSheet();
		add(sheet, entry);
		pending.set(selector, sheet);
	}

	const styles = document.adoptedStyleSheets;
	styles.push(...pending.values());

	return function release(shouldClear = false) {
		for (const [selector, sheet] of pending) {
			if (!shouldClear && !document.querySelector(selector)) {
				continue;
			}

			const index = styles.indexOf(sheet);

			if (index >= 0) {
				styles.splice(index, 1);
			}

			pending.delete(selector);
		}
	};
}
