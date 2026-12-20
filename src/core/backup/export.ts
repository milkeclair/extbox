import { readSyncedSettings } from "@core/settings/sync/read";
import { currentTheme } from "@core/theme/current";

export async function backup() {
	const data = {
		version: 1,
		theme: await currentTheme(),
		settings: await readSyncedSettings(),
	};

	const json = JSON.stringify(data, null, 2);
	const file = new Blob([json], { type: "application/json" });

	const link = document.createElement("a");
	link.href = URL.createObjectURL(file);
	link.download = "extbox.json";
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
