import { shortcutFromEvent } from "@contracts/fromEvent";
import { parseShortcut } from "@contracts/validate";

export interface PageShortcut {
	setting: string;
	onPress: (event: KeyboardEvent) => void;
}

interface ShortcutOptions {
	key: string;
	options: PageShortcut;
	fallback: unknown;
}

export function listenPageShortcut({
	key,
	options: { onPress },
	fallback,
}: ShortcutOptions) {
	const parsed = parseShortcut(fallback);

	if (!parsed) {
		throw Error("ページのショートカットを確認してください");
	}

	const initial = parsed;
	const mac = navigator.platform.startsWith("Mac");
	const binding: { value?: string } = {};

	function onKeyDown(event: KeyboardEvent) {
		if (
			!binding.value ||
			!event.isTrusted ||
			event.defaultPrevented ||
			event.isComposing ||
			event.repeat
		) {
			return;
		}

		if (
			event.target instanceof HTMLElement &&
			(event.target.isContentEditable ||
				event.target.closest("input,textarea,select"))
		) {
			return;
		}

		if (shortcutFromEvent({ event, isMac: mac })?.join("+") === binding.value) {
			onPress(event);
		}
	}

	function changed(changes: Record<string, { newValue?: unknown }>) {
		if (!Object.hasOwn(changes, key)) {
			return;
		}

		const value = changes[key]?.newValue;
		binding.value = (parseShortcut(value) ?? initial).join("+");
	}

	browser.storage.sync.onChanged.addListener(changed);
	document.addEventListener("keydown", onKeyDown);

	// 初回の読み込み中に届いた変更を古い値で上書きしない。
	browser.storage.sync
		.get(key)
		.then((stored) => {
			binding.value ??= (parseShortcut(stored[key]) ?? initial).join("+");
		})
		.catch(console.error);

	return () => {
		browser.storage.sync.onChanged.removeListener(changed);
		document.removeEventListener("keydown", onKeyDown);
	};
}
