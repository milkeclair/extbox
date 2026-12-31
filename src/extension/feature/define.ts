import type { Shortcut } from "@contracts/validate";
import type { Preferences } from "@extension/settings/feature/values";

interface Command<T> {
	title: string;
	shortcut?: Shortcut;
	run(url: string, options: NoInfer<T>): Promise<void>;
}

interface Action<T> extends Command<T> {
	menu?: boolean | "media";
	popup?: boolean;
	command?: boolean;
}

interface FeatureInfo {
	previousId?: string;
	name: string;
	category?: string;
	description: string;
	keywords?: string[];
}

interface Access {
	onDemand?: boolean;
	origins?: string[];
	optional?: browser._manifest.OptionalPermission[];
	runAt?: browser.extensionTypes.RunAt;
	matches?: string[];
	permissions?: browser._manifest.OptionalPermission[];
}

export interface Feature<T extends Preferences = Preferences> {
	id: string;
	info: FeatureInfo;
	access?: Access;
	background?: () => (isActive: boolean) => void;
	settings?: T;
	commands?: Record<string, Command<T>>;
	action?: Action<T>;
}

type Settings<T> = { [K in keyof T]: T[K] extends boolean ? boolean : T[K] };

export function defineFeature<T extends Preferences>(
	feature: Omit<Feature<T>, "id"> & { settings: T },
): Omit<Feature<Settings<T>>, "id"> & { settings: Settings<T> };
export function defineFeature(
	feature: Omit<Feature, "id">,
): Omit<Feature, "id">;
export function defineFeature<T extends Preferences>(
	feature: Omit<Feature<T>, "id">,
) {
	return feature;
}
