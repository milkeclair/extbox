import { featureKey } from "@extension/settings/feature/key";
import { shortcutFromEvent } from "@extension/shortcut/fromEvent";

export interface PageShortcut {
	setting: string;
	onPress: (event: KeyboardEvent) => void;
}

interface ShortcutOptions {
	id: string;
	options: PageShortcut;
	fallback: unknown;
}

export function listenPageShortcut({
	id,
	options: { setting, onPress },
	fallback,
}: ShortcutOptions) {
	if (typeof fallback !== "string") {
		throw Error("ページのショートカットを文字列の設定として定義してください");
	}

	const initial = fallback;
	const key = featureKey(id, setting);
	const mac = navigator.platform.startsWith("Mac");
	const binding: { value?: string } = {};

	function onKeyDown(event: KeyboardEvent) {
		if (
			!binding.value ||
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

		if (shortcutFromEvent({ event, isMac: mac }) === binding.value) {
			onPress(event);
		}
	}

	function changed(changes: Record<string, { newValue?: unknown }>) {
		if (!Object.hasOwn(changes, key)) {
			return;
		}

		const value = changes[key]?.newValue;
		binding.value = typeof value === "string" ? value : initial;
	}

	browser.storage.sync.onChanged.addListener(changed);
	document.addEventListener("keydown", onKeyDown);

	// 初回の読み込み中に届いた変更を古い値で上書きしない。
	browser.storage.sync
		.get(key)
		.then((stored) => {
			binding.value ??= typeof stored[key] === "string" ? stored[key] : initial;
		})
		.catch(console.error);

	return () => {
		browser.storage.sync.onChanged.removeListener(changed);
		document.removeEventListener("keydown", onKeyDown);
	};
}
