import { isShortcut } from "./validate";

type Keys = Pick<
	KeyboardEvent,
	"code" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey"
>;

interface ShortcutInput {
	event: Keys;
	isMac: boolean;
}

export function shortcutFromEvent({ event, isMac }: ShortcutInput) {
	// Firefox は Mac 上で Ctrl を Command に割り当てる。
	if (isMac ? event.ctrlKey : event.metaKey) {
		return;
	}

	const primary = isMac ? event.metaKey : event.ctrlKey;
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
