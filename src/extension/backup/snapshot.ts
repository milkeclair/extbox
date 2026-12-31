import { parseShortcut } from "@contracts/validate";
import { shortcutPrefix } from "@extension/commands/key";
import type { Feature } from "@extension/feature/define";
import { defaultSettings } from "@extension/settings/schema/defaults";
import { keys } from "@extension/settings/schema/keys";
import { normalizeIds } from "@extension/settings/schema/rename";

export async function snapshot(features: Feature[]) {
	const [sync, local] = await Promise.all([
		browser.storage.sync.get(null),
		browser.storage.local.get(null),
	]);

	normalizeIds(features, { sync, local });

	for (const key of Object.keys(sync)) {
		if (key.startsWith(shortcutPrefix)) {
			sync[key] = parseShortcut(sync[key]) ?? sync[key];
		}
	}

	// 未変更の設定も、別端末で同じ状態に戻せるように含める。
	const device: Record<string, unknown> = { [keys.disabled]: [], ...local };

	return {
		version: 2,
		sync: { ...defaultSettings(features), [keys.theme]: "light", ...sync },
		local: device,
	};
}
