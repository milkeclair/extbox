import type { Layout } from "../arrangement/canvas";
import type { Preset } from "./manual/list";
import { resolve } from "./resolve";

export function restorePreset(preset: Preset) {
	const layout: Layout = new Map();

	for (const { selector, patch } of preset.entries) {
		const target = resolve(selector);

		if (!target || layout.has(target)) {
			return;
		}

		const { x, y, width, height, ...options } = patch;
		layout.set(target, { ...options, box: { x, y, width, height } });
	}

	return layout;
}
