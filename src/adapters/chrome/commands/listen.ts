import type { Commands } from "@contracts/commands";
import { registry } from "./registry";

const { id, bindings, ready } = registry;
export const listen: Commands["listen"] = (callback) => {
	browser.runtime.onMessage.addListener((message, sender) => {
		if (message?.channel !== id || !sender.tab || sender.frameId !== 0) {
			return;
		}

		return ready.promise.then(() => {
			if (!message.name) {
				return [...bindings.values()];
			}

			if (sender.tab?.active && bindings.has(message.name)) {
				callback(message.name, sender.tab);
			}

			return true;
		});
	});
};
