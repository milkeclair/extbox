import type { Layout, Patch } from "../arrangement/canvas";
import type { Box } from "../geometry/snapshot";
import { locator } from "./locator";
import { matchesScope } from "./scope";

export interface Preset {
	name: string;
	pattern: string;
	entries: { selector: string; patch: Omit<Patch, "box"> & Partial<Box> }[];
}

interface CaptureOptions {
	name: string;
	pattern: string;
	layout: Layout;
}

export function capturePreset({
	name,
	pattern,
	layout,
}: CaptureOptions): Preset {
	if (
		!pattern.startsWith("/") ||
		/[?#]/.test(pattern) ||
		!matchesScope(pattern, location.pathname)
	) {
		throw Error("現在のパスに一致する / から始まるパターンを入力してください");
	}

	if (!name.trim() || !layout.size) {
		throw Error("配置を変更し、名前を入力してください");
	}

	const entries = [...layout].map(([node, { box, ...patch }]) => ({
		selector: locator(node),
		patch: { ...patch, ...box },
	}));

	return {
		name: name.trim(),
		pattern,
		entries,
	};
}
