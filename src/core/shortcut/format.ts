export function formatShortcut(value: string, mac: boolean) {
	return mac ? value.replace(/^Ctrl\+/, "⌘+").replace("Alt+", "⌥+") : value;
}
