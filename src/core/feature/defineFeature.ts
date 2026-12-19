export interface Feature {
	id: string;
	name: string;
	category?: string;
	background?: () => undefined | (() => void);
	description: string;
	keywords?: string[];
	settings?: Record<string, string>;
	matches?: string[];
	permissions?: browser._manifest.OptionalPermission[];
	action?: {
		menu?: boolean;
		popup?: boolean;
		command?: boolean;
		title: string;
		run: (url: string, options: Record<string, boolean>) => Promise<void>;
	};
}

export function defineFeature(feature: Omit<Feature, "id">) {
	return feature;
}
