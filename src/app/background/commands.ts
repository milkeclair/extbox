import type { Feature } from "@core/feature/define";
import { executeAction } from "@core/feature/execute";
import { featureCommands } from "@core/shortcut/browser/commands";

export function listenCommands(features: Feature[]) {
	const commands = features.flatMap((feature) =>
		featureCommands(feature).map((entry) => ({ ...entry, feature })),
	);

	if (!commands.length) {
		return;
	}

	browser.commands.onCommand.addListener((name, tab) => {
		const entry = commands.find((command) => command.name === name);

		if (entry) {
			executeAction({
				features,
				feature: entry.feature,
				url: tab?.url,
				action: entry.command,
			}).catch(console.error);
		}
	});
}
