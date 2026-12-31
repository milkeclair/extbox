import { parseShortcut } from "./validate";

type Keys = Pick<
	KeyboardEvent,
	"code" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey"
>;

export function shortcutFromEvent({
	event,
	isMac,
}: {
	event: Keys;
	isMac: boolean;
}) {
	if (!isMac && event.metaKey) {
		return;
	}

	const primary = isMac ? event.metaKey : event.ctrlKey;
	const key = event.code.replace(/^(Key|Digit|Arrow)/, "");

	return parseShortcut(
		[
			primary && "Primary",
			isMac && event.ctrlKey && "Control",
			event.altKey && "Alt",
			event.shiftKey && "Shift",
			key,
		].filter(Boolean),
	);
}
