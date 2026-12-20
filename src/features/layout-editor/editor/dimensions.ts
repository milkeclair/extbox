import type { Patch } from "../layout/canvas";

type Change = (patch: Patch) => void;

function numberField(panel: HTMLElement) {
	return (
		label: string,
		value: number,
		[min, max]: [number, number],
		save: (amount: number) => void,
	) => {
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
	};
}

function coordinates(
	panel: HTMLElement,
	current: Patch,
	box: DOMRect,
	change: Change,
) {
	const number = numberField(panel);
	const unit = document.createElement("select");
	unit.className = "wide";
	unit.ariaLabel = "サイズ単位";
	unit.add(new Option("ピクセル", "px"));
	unit.add(new Option("画面に対する割合", "%"));
	unit.value = current.relative ? "%" : "px";
	unit.onchange = () => change({ relative: unit.value === "%" });
	const factor = current.relative ? 100 : 1;

	const widthBasis = current.relative ? innerWidth : 1;
	const heightBasis = current.relative ? innerHeight : 1;
	panel.append(unit);
	number("X 移動量", current.x ?? 0, [-50000, 50000], (x) => change({ x }));
	number("Y 移動量", current.y ?? 0, [-50000, 50000], (y) => change({ y }));
	number(
		"幅",
		((current.width ?? box.width) * factor) / widthBasis,
		[1, 20000],
		(value) => change({ width: (value * widthBasis) / factor }),
	);
	number(
		"高さ",
		((current.height ?? box.height) * factor) / heightBasis,
		[1, 20000],
		(value) => change({ height: (value * heightBasis) / factor }),
	);
}

export function dimensions(
	panel: HTMLElement,
	current: Patch,
	box: DOMRect | undefined,
	change: Change,
) {
	if (box) {
		coordinates(panel, current, box, change);
	}
	const number = numberField(panel);
	number("拡大率 %", (current.scale ?? 1) * 100, [10, 400], (value) =>
		change({ scale: value / 100 }),
	);
	number("不透明度 %", (current.opacity ?? 1) * 100, [5, 100], (value) =>
		change({ opacity: value / 100 }),
	);
}
