import type { Shortcut } from "@contracts/validate";
export type Binding = { name: string; shortcut: Shortcut };
type CommandListener = (name: string, tab?: browser.tabs.Tab) => void;
export interface Commands {
	apply: (
		bindings: Binding[],
		api?: Pick<typeof browser.commands, "getAll" | "update">,
	) => Promise<void>;
	listen: (callback: CommandListener) => void;
}
