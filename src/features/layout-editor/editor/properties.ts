import type { Layout, Patch } from "../layout/canvas";
import { dock } from "../layout/dock";
import { place } from "../layout/place";
import type { Surface } from "./surface";

interface Properties {
	ui: Surface;
	items: HTMLElement[];
	layout: Layout;
	commit: (layout: Layout) => void;
}
export function properties({ ui, items, layout, commit }: Properties) {
	const { panel, button } = ui;
	panel.replaceChildren();
	const first = items[0];
	if (!first) {
		panel.textContent = "ページ上でブロックを選択してください";
		return;
	}
	const current = layout.get(first) ?? {};
	function change(patch: Patch) {
		const next = new Map(layout);
		for (const node of items) {
			next.set(node, { ...layout.get(node), ...patch });
		}
		commit(next);
	}
	const box = first.getBoundingClientRect();
	const title = document.createElement("strong");
	title.textContent =
		items.length > 1
			? `${items.length} 件を選択中`
			: first.localName +
				"　" +
				Math.round(box.width) +
				" × " +
				Math.round(box.height);
	panel.append(title);
	function number(
		label: string,
		value: number,
		min: number,
		max: number,
		save: (n: number) => void,
	) {
		const field = document.createElement("label");
		field.textContent = label;
		const input = document.createElement("input");
		input.type = "number";
		input.value = String(Math.round(value));
		input.min = String(min);
		input.max = String(max);
		input.onchange = () => {
			if (input.value && input.reportValidity()) {
				save(input.valueAsNumber);
			}
		};
		field.append(input);
		panel.append(field);
	}
	const unit = document.createElement("select");
	unit.className = "wide";
	unit.ariaLabel = "サイズ単位";
	unit.add(new Option("ピクセル", "px"));
	unit.add(new Option("画面に対する割合", "%"));
	unit.value = current.relative ? "%" : "px";
	unit.onchange = () => change({ relative: unit.value === "%" });
	const factor = current.relative ? 100 : 1;
	const w = current.relative ? innerWidth : 1,
		h = current.relative ? innerHeight : 1;
	if (items.length === 1) {
		const fit = dock(first, layout);
		if (fit && !current.fixed && !current.collapse && !current.locked) {
			button("左欄に配置", () => commit(fit(true)), panel);
			button("右欄に配置", () => commit(fit(false)), panel);
		}
		panel.append(unit);
		number("X 移動量", current.x ?? 0, -50000, 50000, (x) => change({ x }));
		number("Y 移動量", current.y ?? 0, -50000, 50000, (y) => change({ y }));
		number("幅", ((current.width ?? box.width) * factor) / w, 1, 20000, (n) =>
			change({ width: (n * w) / factor }),
		);
		number(
			"高さ",
			((current.height ?? box.height) * factor) / h,
			1,
			20000,
			(n) => change({ height: (n * h) / factor }),
		);
	}
	number("拡大率 %", (current.scale ?? 1) * 100, 10, 400, (n) =>
		change({ scale: n / 100 }),
	);
	number("不透明度 %", (current.opacity ?? 1) * 100, 5, 100, (n) =>
		change({ opacity: n / 100 }),
	);
	button("前面へ", () => change({ z: 2147483000 }), panel);
	button("背面へ", () => change({ z: 0 }), panel);
	button(
		current.scroll ? "スクロール解除" : "内部スクロール",
		() => change({ scroll: !current.scroll }),
		panel,
	);
	button(
		current.locked ? "固定解除" : "移動をロック",
		() => change({ locked: !current.locked }),
		panel,
	);
	if (items.length === 1) {
		for (const [key, label] of [
			["fixed", "画面に固定"],
			["collapse", "空白を詰める"],
		] as const) {
			button(
				current[key] ? `解除・${label}` : label,
				() => {
					const detached = { ...current, fixed: false, collapse: false };
					if (current[key]) {
						change({ ...detached, x: 0, y: 0 });
						return;
					}
					const parent = first.offsetParent?.getBoundingClientRect();
					const abs = key === "collapse";
					change({
						...detached,
						[key]: true,
						x: box.x - (abs ? (parent?.x ?? -scrollX) : 0),
						y: box.y - (abs ? (parent?.y ?? -scrollY) : 0),
						width: box.width,
						height: box.height,
					});
				},
				panel,
			);
		}
	}
	if (
		items.length === 2 &&
		(current.x || current.y) &&
		!current.fixed &&
		!current.collapse
	) {
		button(
			"元の空白を埋める",
			() => {
				const second = items[1];
				const from = second.getBoundingClientRect();
				const target = {
					x: box.x - (current.x ?? 0),
					y: box.y - (current.y ?? 0),
					width: box.width,
					height: box.height,
				};
				commit(
					new Map(layout).set(second, place(layout, second, from, target)),
				);
			},
			panel,
		).title = "最初に選んだブロックの元の位置に、次のブロックを配置";
	}
	button("非表示", () => change({ hidden: true }), panel);
	button(
		"選択を初期化",
		() => {
			const next = new Map(layout);
			for (const item of items) {
				next.delete(item);
			}
			commit(next);
		},
		panel,
	);
}
