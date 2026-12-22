import type { Feature } from "@extension/feature/define";
import { readSyncedSettings } from "@extension/settings/sync/read";
import { currentTheme } from "@extension/theme/current";

export async function backup(features: Feature[]) {
	const payload = {
		version: 1,
		theme: await currentTheme(),
		settings: await readSyncedSettings(features),
	};

	const json = JSON.stringify(payload, null, 2);
	const file = new Blob([json], { type: "application/json" });

	const link = document.createElement("a");
	link.href = URL.createObjectURL(file);
	link.download = "extbox.json";
	link.click();
	const revokeDelayMs = 1000;
	setTimeout(() => URL.revokeObjectURL(link.href), revokeDelayMs);
}
