import type { Box } from "@web/geometry/snapshot";
import { matchesScope } from "@web/navigation/path";
import type { Layout, Patch } from "../layout/canvas";
import { savedEntries } from "./entries";
import { identify } from "./identify";

export interface Preset {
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

	if (
		skipped &&
		!confirm(
			`${skipped}件は個別に識別できないため今回のみ適用します。保存を続けますか？ 同じ一覧の幅を保存する場合はキャンセルして「類似要素の幅を揃える」を選んでください。`,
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
