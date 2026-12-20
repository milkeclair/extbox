import { executeAction } from "@core/feature/executeAction";
import { features } from "@generated/features";
import { featureCommands } from "./featureCommands";

export function listenCommands() {
	const commands = features.flatMap((feature) =>
		featureCommands(feature).map((entry) => ({ ...entry, feature })),
	);
	if (!commands.length) return;

	browser.commands.onCommand.addListener((name, tab) => {
		const entry = commands.find((command) => command.name === name);
		if (entry)
			executeAction(entry.feature, tab?.url, entry.command).catch(
				console.error,
			);
	});
}
