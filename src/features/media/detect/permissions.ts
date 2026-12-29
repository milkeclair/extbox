import { sitePattern } from "@extension/site/pattern";

export function permissions(origin: string): browser.permissions.Permissions {
	return {
		origins: [sitePattern(new URL(origin))],
		permissions: ["webRequest"],
	};
}
