import { isShortcut } from "./validate";

type Keys = Pick<
	KeyboardEvent,
	"code" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey"
>;

export function shortcutFromEvent(event: Keys, mac: boolean) {
	// Firefox は Mac 上で Ctrl を Command に割り当てる。
	if (mac ? event.ctrlKey : event.metaKey) {
		return;
	}

	const primary = mac ? event.metaKey : event.ctrlKey;
	const key = event.code.replace(/^(Key|Digit|Arrow)/, "");
	const shortcut = [
		primary && "Ctrl",
		event.altKey && "Alt",
		event.shiftKey && "Shift",
		key,
	]
		.filter(Boolean)
		.join("+");

	if (shortcut && isShortcut(shortcut)) {
		return shortcut;
	}
}
