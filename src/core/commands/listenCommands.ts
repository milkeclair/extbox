import { features } from "../../registry";
import { executeAction } from "../feature/executeAction";

export function listenCommands() {
	if (!features.some((feature) => feature.action?.command)) return;
	browser.commands.onCommand.addListener((name, tab) => {
		const feature = features.find(
			(feature) => feature.id === name && feature.action?.command,
		);
		if (feature) executeAction(feature, tab?.url).catch(console.error);
	});
}
