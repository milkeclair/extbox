export function formatShortcut(value: string, isMac: boolean) {
	return isMac ? value.replace(/^Ctrl\+/, "⌘+").replace("Alt+", "⌥+") : value;
}
