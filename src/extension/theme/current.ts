import { keys } from "@extension/settings/schema/keys";
import { parseTheme } from "./parse";

export async function currentTheme() {
	const stored: unknown = (await browser.storage.sync.get(keys.theme))[
		keys.theme
	];

	return parseTheme(stored ?? "light");
}
