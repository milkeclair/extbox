import { listen } from "@adapter/commands/listen";
import { featureCommands } from "@extension/commands/commands";
import type { Feature } from "@extension/feature/define";
import { executeAction } from "@extension/feature/execute";

export function listenCommands(features: Feature[]) {
	const commands = features.flatMap((feature) =>
		featureCommands(feature).map((entry) => ({ ...entry, feature })),
	);

	if (!commands.length) {
		return;
	}

	listen((name, tab) => {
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
