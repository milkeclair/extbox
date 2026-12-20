import type { Preferences } from "../storage/featureValues";

export interface Feature<T extends Preferences = Preferences> {
	id: string;
	name: string;
	category?: string;
	background?: () => undefined | (() => void);
	description: string;
	keywords?: string[];
	settings?: T;
	matches?: string[];
	permissions?: browser._manifest.OptionalPermission[];
	action?: {
		menu?: boolean;
		popup?: boolean;
		command?: boolean;
		title: string;
		run(url: string, options: NoInfer<T>): Promise<void>;
	};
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
