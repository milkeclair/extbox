import { featureKey } from "@extension/settings/feature/key";
import { siteKey } from "@extension/site/siteKey";

const id = "layout-editor";
export const layoutKeys = {
	id,
	sites: siteKey(id),
	motion: featureKey(id, "motion"),

	sync: (origin: string) => `${id}:sync:${origin}`,
};
