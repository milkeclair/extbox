import { expect, test } from "bun:test";
import { initialStyles } from "./initial";

function sheet() {
	const cssRules: {
		selectorText: string;
		style: { setProperty: (key: string, value: string) => void };
		properties: Map<string, string>;
	}[] = [];

	return {
		cssRules,
		insertRule() {
			const properties = new Map<string, string>();

			return (
				cssRules.push({
					selectorText: "",
					style: { setProperty: properties.set.bind(properties) },
					properties,
				}) - 1
			);
		},
	};
}

function page() {
	const existing = sheet();
	const sheets = [existing];
	const present = new Set(["#present"]);
	const document = {
		adoptedStyleSheets: sheets,
		querySelector: (selector: string) => present.has(selector),
	};

	const replacements: [string, unknown][] = [
		["document", document],
		[
			"CSSStyleSheet",
			function Sheet() {
				return sheet();
			},
		],
		["CSSStyleRule", Object],
	];
	const originals = replacements.map(([name, value]) => {
		const descriptor = Object.getOwnPropertyDescriptor(globalThis, name);
		Object.defineProperty(globalThis, name, { value, configurable: true });

		return { name, descriptor };
	});

	return {
		sheets,
		present,
		existing,
		[Symbol.dispose]() {
			for (const { name, descriptor } of originals) {
				if (descriptor) {
					Object.defineProperty(globalThis, name, descriptor);
				} else {
					Reflect.deleteProperty(globalThis, name);
				}
			}
		},
	};
}

test("対象が現れたら計測前に先行CSSを外し、終了時はページのシートを残す", () => {
	using view = page();
	const release = initialStyles([
		{ selector: "#present", patch: { hidden: true } },
		{ selector: "#late", patch: { hidden: true } },
		{ selector: "#free", patch: { free: true, x: 35, width: 700 } },
	]);
	const [, late, free] = view.sheets;
	expect(late.cssRules[0].properties.get("display")).toBe("none");
	expect(free.cssRules[0].properties.get("translate")).toBe("35px 0px");
	expect(free.cssRules[0].properties.get("width")).toBe("700px");

	view.present.add("#late");
	release();
	expect(view.sheets).toEqual([view.existing, free]);
	release(true);
	expect(view.sheets).toEqual([view.existing]);
});

test("分割やグループの一部だけには適用せず、類似要素の幅は親の範囲に限定する", () => {
	using view = page();
	initialStyles([
		{
			selector: "#left",
			patch: {
				flow: {
					axis: "width",
					gap: 0,
					parts: [
						{ tile: 0, weight: 1 },
						{ tile: 1, weight: 1 },
					],
				},
			},
		},
		{ selector: "#right", patch: { width: 240 } },
		{ selector: "#group", patch: { group: "pair", hidden: true } },
		{
			selector: "#list",
			patch: { widths: [{ selector: ":scope > article", width: 180 }] },
		},
	]);
	const [, list] = view.sheets;
	expect(view.sheets).toEqual([view.existing, list]);
	const item = list.cssRules.find((rule) =>
		rule.selectorText.endsWith("> article"),
	);
	expect(item?.selectorText).toContain("#list");
	expect(item?.properties.get("width")).toBe("180px");
});
