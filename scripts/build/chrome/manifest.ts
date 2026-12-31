import { readFileSync } from "node:fs";

export function chromeManifest(
	base: browser._manifest.WebExtensionManifest,
): Record<string, unknown> {
	const permissions = (base.permissions ?? []).map((name) =>
		name === "menus" ? "contextMenus" : name,
	);
	const optional = base.optional_permissions?.filter(
		(name) =>
			name !== "webRequestBlocking" && name !== "webRequestFilterResponse",
	);

	return {
		manifest_version: 3,
		minimum_chrome_version: "148",
		message_serialization: "structured_clone",
		key: readFileSync("scripts/build/chrome/identity.pub", "utf8").trim(),
		name: base.name,
		version: base.version,
		incognito: base.incognito,
		icons: base.icons,
		action: base.action,
		options_ui: base.options_ui,
		web_accessible_resources: base.web_accessible_resources,
		background: { service_worker: "background.js" },
		permissions: [...permissions, "offscreen", "alarms", "nativeMessaging"],
		optional_permissions: optional,
		optional_host_permissions: base.optional_host_permissions,
	};
}
