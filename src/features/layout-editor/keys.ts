import { siteKey } from "@core/page/siteKey";
import { featureKey } from "@core/settings/feature/key";

const id = "layout-editor";
export const layoutKeys = {
	id,
	sites: siteKey(id),
	motion: featureKey(id, "motion"),
	last: (origin: string, path: string) => `${id}:last:${origin}${path}`,
	sync: (origin: string) => `${id}:sync:${origin}`,
};
