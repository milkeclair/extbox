import { expect, test } from "bun:test";
import { canUseLogin } from "./login";

const tab = {
	url: "https://example.com/watch",
	incognito: false,
	cookieStoreId: "firefox-default",
};
const stream = "https://example.com/media/index.m3u8";

test("通常タブと同じオリジンの配信にはログイン状態を使う", () => {
	expect(canUseLogin(tab, stream)).toBe(true);
	expect(canUseLogin(tab, "https://cdn.example.com/index.m3u8")).toBe(false);
	expect(canUseLogin(tab, "https://example.com:8443/index.m3u8")).toBe(false);
});

test("通常タブと異なるセッションや保護されていない通信ではログイン状態を使わない", () => {
	const url = "http://example.com/";

	expect(canUseLogin({ ...tab, incognito: true }, stream)).toBe(false);
	expect(canUseLogin({ ...tab, cookieStoreId: undefined }, stream)).toBe(false);
	expect(canUseLogin({ ...tab, url }, url)).toBe(false);
});
