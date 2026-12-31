import type { Commands } from "@contracts/commands";
export const listen: Commands["listen"] = (callback) => {
	browser.commands?.onCommand.addListener(callback);
};
