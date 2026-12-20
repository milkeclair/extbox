import { parseTheme } from "./parse";

export async function currentTheme() {
	const stored: unknown = (await browser.storage.sync.get("theme")).theme;

	return parseTheme(stored ?? "light");
}
