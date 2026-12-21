import type { Layout } from "../arrangement/canvas";
import { locator } from "./locator";
import type { Preset } from "./manual/list";
import { matchesScope } from "./scope";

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
