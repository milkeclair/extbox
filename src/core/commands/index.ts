import { features } from "../../registry";
import { execute } from "../feature/lifecycle";
export function listenCommands() {
	if (!features.some((f) => f.action?.command)) return;
	browser.commands.onCommand.addListener((name, tab) => {
		const f = features.find((f) => f.id === name && f.action?.command);
		if (f) execute(f, tab?.url).catch(console.error);
	});
}
