import type { Binding } from "@contracts/commands";
import { formatShortcut } from "@contracts/format";
import { shortcutFromEvent } from "@contracts/fromEvent";

const channel = "extbox-commands";
const isMac = navigator.platform.startsWith("Mac");
const keys = new Map<string, string>();

function apply(entries: Binding[]) {
	keys.clear();

	for (const { name, shortcut } of entries) {
		keys.set(formatShortcut(shortcut, isMac), name);
	}
}

function pressed(event: KeyboardEvent) {
	if (
		!event.isTrusted ||
		event.isComposing ||
		event.repeat ||
		event.defaultPrevented ||
		!keys.size
	) {
		return;
	}

	const field = event.composedPath()[0];

	if (
		field instanceof HTMLElement &&
		(field.isContentEditable || field.closest("input,textarea,select"))
	) {
		return;
	}

	const shortcut = shortcutFromEvent({ event, isMac });
	const name = shortcut && keys.get(formatShortcut(shortcut, isMac));

	if (name) {
		event.preventDefault();
		void browser.runtime.sendMessage({ channel, name });
	}
}

const marker = Symbol.for(channel);

if (!Object.hasOwn(globalThis, marker)) {
	Object.defineProperty(globalThis, marker, { value: true });
	browser.runtime.onMessage.addListener((message) => {
		if (message?.channel === channel && Array.isArray(message.bindings)) {
			apply(message.bindings);

			return Promise.resolve(true);
		}
	});
	document.addEventListener("keydown", pressed);
	void browser.runtime.sendMessage({ channel }).then(apply);
}
