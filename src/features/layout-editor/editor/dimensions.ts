import type { Patch } from "../layout/canvas";

const offsetRange = { min: -50000, max: 50000 };
const opacityRange = { min: 5, max: 100 };
const sizeRange = { min: 1, max: 20000 };
const scaleRange = { min: 10, max: 400 };
const percent = 100;

type Change = (patch: Patch) => void;

interface FieldOptions {
	label: string;
	value: number;
	range: { min: number; max: number };
	save: (amount: number) => void;
}

function numberField(panel: HTMLElement) {
	return ({ label, value, range: { min, max }, save }: FieldOptions) => {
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

interface CoordinatesOptions {
	panel: HTMLElement;
	current: Patch;
	box: DOMRect;
	change: Change;
}

function coordinates({ panel, current, box, change }: CoordinatesOptions) {
	const number = numberField(panel);
	const unit = document.createElement("select");
	unit.className = "wide";
	unit.ariaLabel = "サイズ単位";
	unit.add(new Option("ピクセル", "px"));
	unit.add(new Option("画面に対する割合", "%"));
	unit.value = current.relative ? "%" : "px";
	unit.onchange = () => change({ relative: unit.value === "%" });
	const factor = current.relative ? percent : 1;

	const widthBasis = current.relative ? innerWidth : 1;
	const heightBasis = current.relative ? innerHeight : 1;
	panel.append(unit);
	number({
		label: "X 移動量",
		value: current.x ?? 0,
		range: offsetRange,
		save: (x) => change({ x }),
	});
	number({
		label: "Y 移動量",
		value: current.y ?? 0,
		range: offsetRange,
		save: (y) => change({ y }),
	});
	number({
		label: "幅",
		value: ((current.width ?? box.width) * factor) / widthBasis,
		range: sizeRange,
		save: (value) => change({ width: (value * widthBasis) / factor }),
	});
	number({
		label: "高さ",
		value: ((current.height ?? box.height) * factor) / heightBasis,
		range: sizeRange,
		save: (value) => change({ height: (value * heightBasis) / factor }),
	});
}

interface DimensionsOptions {
	panel: HTMLElement;
	current: Patch;
	box: DOMRect | undefined;
	change: Change;
}

export function dimensions({ panel, current, box, change }: DimensionsOptions) {
	if (box) {
		coordinates({ panel, current, box, change });
	}

	const number = numberField(panel);
	number({
		label: "拡大率 %",
		value: (current.scale ?? 1) * percent,
		range: scaleRange,
		save: (value) => change({ scale: value / percent }),
	});
	number({
		label: "不透明度 %",
		value: (current.opacity ?? 1) * percent,
		range: opacityRange,
		save: (value) => change({ opacity: value / percent }),
	});
}
