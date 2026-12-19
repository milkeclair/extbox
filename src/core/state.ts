import { features } from "../registry";
import type { Feature } from "./feature";
export type Preferences = Record<string, boolean>;
export function defaults() {
	const state: Preferences = { menus: true };
	for (const f of features) {
		state[f.id] = false;
		for (const key of Object.keys(f.settings ?? {}))
			state[`${f.id}.${key}`] = false;
	}
	return state;
}
export function parse(value: unknown) {
	if (!value || typeof value !== "object" || Array.isArray(value))
		throw Error("設定ファイルが不正です");
	const state = defaults();
	for (const [k, v] of Object.entries(value)) {
		if (!Object.hasOwn(state, k) || typeof v !== "boolean")
			throw Error("不明な設定です");
		state[k] = v;
	}
	return state;
}
export async function read() {
	const state = defaults();
	const saved = await browser.storage.sync.get(Object.keys(state));
	return parse(saved);
}
export function required(f: Feature) {
	return { origins: f.matches ?? [], permissions: f.permissions ?? [] };
}
export async function allowed(f: Feature) {
	return (
		!(f.matches?.length || f.permissions?.length) ||
		browser.permissions.contains(required(f))
	);
}
export async function release(f: Feature, state: Preferences) {
	const others = features.filter(
		(other) => other.id !== f.id && state[other.id],
	);
	const origins =
		f.matches?.filter((p) => !others.some((o) => o.matches?.includes(p))) ?? [];
	const permissions =
		f.permissions?.filter(
			(p) => !others.some((o) => o.permissions?.includes(p)),
		) ?? [];
	if (origins.length || permissions.length)
		await browser.permissions.remove({ origins, permissions });
}
export async function execute(f: Feature, url?: string) {
	const state = await read();
	if (!state[f.id] || !(await allowed(f)) || !f.action)
		throw Error("設定で機能を有効にしてください");
	if (!url || !/^https?:/.test(url))
		throw Error("Web ページで実行してください");
	const options = Object.fromEntries(
		Object.keys(f.settings ?? {}).map((k) => [k, state[`${f.id}.${k}`]]),
	);
	await f.action.run(url, options);
}
