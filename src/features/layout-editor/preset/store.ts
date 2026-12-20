import type { Layout, Patch } from "../layout/canvas";
import { locator } from "../selection/locator";
import { matchesScope } from "./scope";

const presetBudget = 8000;

export interface Preset {
	name: string;
	pattern: string;
	width: number;
	height: number;
	entries: { selector: string; patch: Patch }[];
}
const key = () => `layout-editor:${location.origin}`;

interface CaptureOptions {
	name: string;
	pattern: string;
	layout: Layout;
}

function capture({ name, pattern, layout }: CaptureOptions): Preset {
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

	const entries = [...layout].map(([node, patch]) => ({
		selector: locator.create(node),
		patch,
	}));

	return {
		name: name.trim(),
		pattern,
		width: innerWidth,
		height: innerHeight,
		entries,
	};
}

function restore(preset: Preset) {
	const layout: Layout = new Map();

	for (const { selector, patch } of preset.entries) {
		const target = locator.resolve(selector);

		if (!target || layout.has(target)) {
			return;
		}

		const sx = innerWidth / preset.width,
			sy = innerHeight / preset.height;
		layout.set(
			target,
			patch.relative
				? {
						...patch,
						x: (patch.x ?? 0) * sx,
						y: (patch.y ?? 0) * sy,
						width: patch.width && patch.width * sx,
						height: patch.height && patch.height * sy,
					}
				: patch,
		);
	}

	return layout;
}

async function list(isSynced: boolean): Promise<Preset[]> {
	const storage = isSynced ? browser.storage.sync : browser.storage.local;
	const stored = await storage.get(key());
	const presets: unknown = stored[key()];

	return Array.isArray(presets) ? presets : [];
}

async function write(presets: Preset[], isSynced: boolean) {
	const storage = isSynced ? browser.storage.sync : browser.storage.local;

	if (
		isSynced &&
		new TextEncoder().encode(JSON.stringify(presets) + key()).length >
			presetBudget
	) {
		throw Error("同期容量を超えました。プリセットを減らしてください");
	}

	await storage.set({ [key()]: presets });
}

function applicable(presets: Preset[]) {
	return presets.filter((preset) =>
		matchesScope(preset.pattern, location.pathname),
	);
}
export const store = { capture, restore, list, write, applicable, key };
