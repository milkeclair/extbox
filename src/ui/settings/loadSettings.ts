import { hasPermissions } from "../../core/permissions/hasPermissions";
import { currentTheme } from "../../core/storage/currentTheme";
import { getLocallyDisabledIds } from "../../core/storage/getLocallyDisabledIds";
import { readSyncedSettings } from "../../core/storage/readSyncedSettings";
import { features } from "../../registry";

async function loadPermissions() {
	const entries = await Promise.all(
		features.map(
			async (feature): Promise<[string, boolean]> => [
				feature.id,
				await hasPermissions(feature),
			],
		),
	);

	return Object.fromEntries(entries);
}

export async function loadSettings() {
	const [settings, disabled, theme, grants] = await Promise.all([
		readSyncedSettings(),
		getLocallyDisabledIds(),
		currentTheme(),
		loadPermissions(),
	]);

	return { settings, disabled, theme, grants };
}

export type SettingsSnapshot = Awaited<ReturnType<typeof loadSettings>>;
