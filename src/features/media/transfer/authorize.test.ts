import { afterEach, expect, test } from "bun:test";
import { authorize } from "./authorize";

const original = Object.getOwnPropertyDescriptor(globalThis, "browser");
const source = { url: "https://example.com/index.m3u8", loginTab: 1 };

afterEach(() => {
	if (original) {
		Object.defineProperty(globalThis, "browser", original);
	} else {
		Reflect.deleteProperty(globalThis, "browser");
	}
});

test("選択したタブが別のオリジンに移動したら認証付き保存を止める", async () => {
	const tab = {
		url: "https://example.com/watch",
		cookieStoreId: "firefox-default",
		incognito: false,
	};
	Object.defineProperty(globalThis, "browser", {
		configurable: true,
		value: { tabs: { get: async () => tab } },
	});
	await authorize(source);
	tab.url = "https://example.com:8443/watch";

	await expect(authorize(source)).rejects.toThrow("ログイン状態");
});

test("コンテナのログイン状態を通常のセッションで代用しない", async () => {
	const tab = {
		url: source.url,
		cookieStoreId: "firefox-container-1",
		incognito: false,
	};
	Object.defineProperty(globalThis, "browser", {
		configurable: true,
		value: { tabs: { get: async () => tab } },
	});

	await expect(authorize(source)).rejects.toThrow("ログイン状態");
});
