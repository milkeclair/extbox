import { featureCommands } from "@extension/commands/commands";
import type { Feature } from "@extension/feature/define";
import { requiredPermissions } from "@extension/permission/required";
import { version } from "../../../package.json";

export function createManifest(
	features: Feature[],
): browser._manifest.WebExtensionManifest {
	const origins = hostPermissions(features);
	const resources = [];
	const commands: Record<string, { description: string }> = {};

	for (const feature of features) {
		const { id, access: { matches } = {} } = feature;

		if (matches?.length) {
			resources.push({ resources: [`${id}.content.css`], matches });
		}

		for (const { name, command } of featureCommands(feature)) {
			commands[name] = { description: command.title };
		}
	}

	return {
		manifest_version: 3,
		incognito: "not_allowed",
		web_accessible_resources: resources,
		commands,
		name: "Extbox",
		version,
		browser_specific_settings: {
			gecko_android: { strict_min_version: "142.0" },
			gecko: {
				id: "extbox@milkeclair.com",
				strict_min_version: "140.0",
				data_collection_permissions: {
					required: ["browsingActivity", "websiteContent"],
				},
			},
		},
		icons: { 128: "icon.png" },
		action: { default_icon: "icon.png", default_popup: "popup.html" },
		options_ui: { page: "options.html", open_in_tab: true },
		permissions: [
			"storage",
			"activeTab",
			"menus",
			...(origins.length ? ["scripting" as const] : []),
		],
		optional_permissions: [
			...new Set(
				features.flatMap(({ access }) => [
					...(access?.permissions ?? []),
					...(access?.optional ?? []),
				]),
			),
		],
		optional_host_permissions: origins,
		background: { scripts: ["background.js"] },
	};
}

function hostPermissions(features: Feature[]) {
	return [
		...new Set(
			features.flatMap((feature) =>
				feature.access?.onDemand
					? ["https://*/*", "http://*/*"]
					: requiredPermissions(feature).origins,
			),
		),
	];
}
