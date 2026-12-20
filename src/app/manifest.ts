import type { Feature } from "@core/feature/define";
import { featureCommands } from "@core/shortcut/browser/commands";
import { version } from "../../package.json";

export function createManifest(features: Feature[]) {
	const origins = [
		...new Set(
			features.flatMap((feature) =>
				feature.onDemand
					? ["https://*/*", "http://*/*"]
					: (feature.matches ?? []),
			),
		),
	];
	const resources = [];
	const commands: Record<string, { description: string }> = {};

	for (const feature of features) {
		const { id, matches } = feature;

		if (matches?.length) {
			resources.push({ resources: [`${id}.content.css`], matches });
		}

		for (const { name, command } of featureCommands(feature)) {
			commands[name] = { description: command.title };
		}
	}

	return {
		manifest_version: 3,
		web_accessible_resources: resources,
		commands,
		name: "Extbox",
		version,
		browser_specific_settings: {
			gecko: {
				id: "extbox@milkeclair.com",
				update_url:
					"https://github.com/milkeclair/extbox/releases/latest/download/updates.json",
				strict_min_version: "140.0",
				data_collection_permissions: { required: ["none"] },
			},
		},
		icons: { 128: "icon.png" },
		action: { default_icon: "icon.png", default_popup: "popup.html" },
		options_ui: { page: "options.html", open_in_tab: true },
		permissions: [
			"storage",
			"activeTab",
			"menus",
			...(origins.length ? ["scripting"] : []),
		],
		optional_permissions: [
			...new Set(features.flatMap((feature) => feature.permissions ?? [])),
		],
		optional_host_permissions: origins,
		background: { scripts: ["background.js"] },
	};
}
