import type { Shortcut } from "./validate";

export function formatShortcut(value: Shortcut, isMac: boolean) {
	return value
		.map((key) => {
			if (key === "Primary") {
				return isMac ? "⌘" : "Ctrl";
			}

			if (key === "Control") {
				return isMac ? "⌃" : "Ctrl";
			}

			return isMac && key === "Alt" ? "⌥" : key;
		})
		.join("+");
}
