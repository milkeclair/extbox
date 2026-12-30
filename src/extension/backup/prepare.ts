import type { Feature } from "@extension/feature/define";
import { defaultSettings } from "@extension/settings/schema/defaults";
import { keys } from "@extension/settings/schema/keys";
import { normalizeIds } from "@extension/settings/schema/rename";
import { validateValue } from "@extension/settings/schema/validate";
import { siteKey } from "@extension/site/siteKey";
import { parseTheme } from "@extension/theme/parse";
import { parseBackup } from "./parse";
import { isRecord } from "./record";

type Area = "local" | "sync";
type Values = Record<string, unknown>;
export type Importer = (entry: {
	area: Area;
	key: string;
	value: unknown;
	current: unknown;
}) => unknown;
export interface Registry {
	features: Feature[];
	importers: Partial<Record<string, Importer>>;
}

function device(
	value: unknown,
	{ key, features }: { key: string; features: Feature[] },
) {
	if (
		!Array.isArray(value) ||
		!value.every((item) => typeof item === "string")
	) {
		throw Error("端末設定が不正です");
	}

	if (key === keys.disabled) {
		return value;
	}

	if (
		!features.some((feature) => key === siteKey(feature.id)) ||
		!value.every((site) => /^https?:\/\/[^/*]+\/\*$/.test(site))
	) {
		throw Error("サイト設定が不正です");
	}

	return value;
}

function validate(
	{ features, importers }: Registry,
	{ area, values, current }: { area: Area; values: Values; current: Values },
) {
	const defaults = defaultSettings(features);
	const updates = new Map<string, unknown>();

	for (const [key, value] of Object.entries(values)) {
		const feature = features.find((item) => key.startsWith(`${item.id}:`));

		const importer = feature && importers[feature.id];

		if (importer && key !== siteKey(feature.id)) {
			const merged = importer({
				key,
				value,
				area,
				current: current[key],
			});

			if (merged !== undefined) {
				updates.set(key, merged);
			}
		} else if (area === "local") {
			updates.set(key, device(value, { key, features }));
		} else if (key === keys.theme) {
			updates.set(key, parseTheme(value));
		} else {
			updates.set(key, validateValue({ defaults, key, value }));
		}
	}

	return Object.fromEntries(updates);
}

export async function prepare(registry: Registry, payload: unknown) {
	if (isRecord(payload) && payload.version === 2) {
		const { sync: storedSync, local: storedLocal } = payload;

		if (!isRecord(storedSync) || !isRecord(storedLocal)) {
			throw Error("バックアップの形式が不正です");
		}

		const sync = { ...storedSync };
		const local = { ...storedLocal };
		normalizeIds(registry.features, { sync, local });

		const [shared, deviceData] = await Promise.all([
			browser.storage.sync.get(Object.keys(sync)),
			browser.storage.local.get(Object.keys(local)),
		]);

		return {
			sync: validate(registry, { area: "sync", values: sync, current: shared }),
			local: validate(registry, {
				area: "local",
				values: local,
				current: deviceData,
			}),
		};
	}

	const { settings, theme } = parseBackup(
		payload,
		defaultSettings(registry.features),
	);

	return { sync: { ...settings, [keys.theme]: theme }, local: {} };
}
