export interface Feature {
	id: string;
	name: string;
	description: string;
	keywords?: string[];
	settings?: Record<string, string>;
	matches?: string[];
	permissions?: browser._manifest.OptionalPermission[];
	action?: {
		title: string;
		run: (url: string, options: Record<string, boolean>) => Promise<void>;
	};
}
export function defineFeature(feature: Omit<Feature, "id">) {
	return feature;
}
