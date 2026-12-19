import { features } from "../../registry";
import { getLocallyDisabledIds } from "./local";

export type Preferences = Record<string, boolean>;

export function defaultSettings() {
	const state: Preferences = { menus: true };

	for (const feature of features) {
		state[feature.id] = false;
		for (const key of Object.keys(feature.settings ?? {}))
			state[`${feature.id}.${key}`] = false;
	}

	return state;
}

export function parseSettings(input: unknown) {
	if (!input || typeof input !== "object" || Array.isArray(input))
		throw Error("設定ファイルが不正です");

	const state = defaultSettings();

	for (const [key, value] of Object.entries(input)) {
		if (!Object.hasOwn(state, key) || typeof value !== "boolean")
			throw Error("不明な設定です");

		state[key] = value;
	}

	return state;
}

export async function readSyncedSettings() {
	const state = defaultSettings();
	const saved: unknown = await browser.storage.sync.get(Object.keys(state));

	return parseSettings(saved);
}

export async function readEffectiveSettings() {
	const state = await readSyncedSettings();

	for (const id of await getLocallyDisabledIds()) state[id] = false;

	return state;
}

export function theme(value: unknown) {
	if (value === "light" || value === "dark" || value === "system") return value;
	throw Error("テーマが不正です");
}

export async function currentTheme() {
	const stored: unknown = (await browser.storage.sync.get("theme")).theme;

	return theme(stored ?? "system");
}

export function saveSetting(key: string, value: boolean) {
	return browser.storage.sync.set({ [key]: value });
}

export function saveTheme(value: string) {
	return browser.storage.sync.set({ theme: theme(value) });
}
