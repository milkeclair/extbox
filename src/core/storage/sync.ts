import { features } from "../../registry";
import { disabledHere } from "./local";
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
export async function synced() {
	const state = defaults();
	const saved = await browser.storage.sync.get(Object.keys(state));
	return parse(saved);
}

export async function read() {
	const state = await synced();
	for (const id of await disabledHere()) state[id] = false;
	return state;
}
export function theme(value: unknown) {
	if (value === "light" || value === "dark" || value === "system") return value;
	throw Error("テーマが不正です");
}
export async function currentTheme() {
	return theme((await browser.storage.sync.get("theme")).theme ?? "system");
}
