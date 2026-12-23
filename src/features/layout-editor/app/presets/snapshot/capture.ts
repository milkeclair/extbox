import type { Box } from "@web/geometry/snapshot";
import { matchesScope } from "@web/navigation/path";
import type { Layout, Patch } from "../../layout/render/canvas";
import { savedEntries } from "./entries";
import { identify } from "./identify";

export interface Preset {
	id?: string;
	local?: true;
	name: string;
	pattern: string;
	entries: {
		selector: string;
		patch: Omit<Patch, "box"> & Partial<Box> & { free?: boolean };
	}[];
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

	const entries = savedEntries(layout, (node) => identify(layout, node));
	const skipped = layout.size - entries.length;

	if (!entries.length) {
		throw Error(
			"保存できる変更がありません。レイヤー一覧の「今回のみ」を確認してください",
		);
	}

	if (
		skipped &&
		!confirm(
			`${skipped}件の対象を特定できません。レイヤー一覧で「今回のみ」と表示される変更を除き、残り${entries.length}件を保存しますか？`,
		)
	) {
		throw Error("保存をキャンセルしました");
	}

	return {
		name: name.trim(),
		pattern,
		entries,
	};
}
