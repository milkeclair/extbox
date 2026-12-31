import { isRecord } from "@extension/backup/record";
import type { Preset } from "../app/presets/snapshot/capture";
import { readPosition } from "../storage/readPosition";
import { layoutKeys } from "../storage/storageKeys";
import { checkPreset } from "./checkPreset";

type Entry = {
	area: "local" | "sync";
	key: string;
	value: unknown;
	current: unknown;
};

function merge(current: unknown, incoming: unknown) {
	const existing = current === undefined ? [] : current;

	if (!Array.isArray(existing) || !Array.isArray(incoming)) {
		throw Error("プリセット一覧が不正です");
	}

	const merged: Preset[] = [...existing];

	for (const item of incoming) {
		checkPreset(item);

		if (
			!merged.some(
				(saved) =>
					saved.name === item.name || (item.id && saved.id === item.id),
			)
		) {
			merged.push(item);
		}
	}

	return merged.length > existing.length ? merged : undefined;
}

function history(value: unknown) {
	return (
		isRecord(value) &&
		typeof value.selection === "string" &&
		typeof value.pattern === "string" &&
		value.pattern.startsWith("/") &&
		Number.isSafeInteger(value.revision)
	);
}

function automatic(value: unknown) {
	if (!isRecord(value)) {
		throw Error("自動復元の設定が不正です");
	}

	if ("preset" in value) {
		checkPreset(value.preset);

		if (!Number.isSafeInteger(value.revision)) {
			throw Error("自動復元の履歴が不正です");
		}
	} else if (typeof value.selection !== "string") {
		checkPreset(value);
	}

	return value;
}

export default function importData({ area, key, value, current }: Entry) {
	const suffix = key.slice(layoutKeys.id.length + 1);
	const match = /^(?:(last|scopes|toolbar):)?(https?:\/\/.+)$/.exec(suffix);

	if (!match) {
		throw Error("配置の保存先が不正です");
	}

	const [, kind, url] = match;
	const parsed = new URL(url);

	if (
		kind === "last" &&
		area === "local" &&
		parsed.origin + parsed.pathname === url
	) {
		return automatic(value);
	}

	if (parsed.origin !== url) {
		throw Error("サイトが不正です");
	}

	if (kind === "toolbar" && area === "local") {
		const position = readPosition(value);

		if (!position) {
			throw Error("編集バーの位置が不正です");
		}

		return position;
	}

	if (!kind) {
		return merge(current, value);
	}

	if (
		kind === "scopes" &&
		area === "local" &&
		Array.isArray(value) &&
		value.every(history)
	) {
		return value;
	}

	throw Error("配置の保存先が不正です");
}
