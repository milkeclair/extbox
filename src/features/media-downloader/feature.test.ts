import { afterEach, expect, test } from "bun:test";
import { enableFeature } from "@extension/feature/enable";
import { hasPermissions } from "@extension/permission/has";
import media from "./feature";

const original = Object.getOwnPropertyDescriptor(globalThis, "browser");
const feature = { ...media, id: "media-downloader" };

afterEach(() => {
	if (original) {
		Object.defineProperty(globalThis, "browser", original);
	} else {
		Reflect.deleteProperty(globalThis, "browser");
	}
});

function setup(isAllowed: boolean) {
	const requests: browser.permissions.Permissions[] = [];
	const writes: unknown[] = [];
	const permissions = {
		contains: async ({ permissions = [] }: browser.permissions.Permissions) =>
			permissions.every(
				(name) => name === "webRequest" || name === "downloads",
			),
		request: async (required: browser.permissions.Permissions) => {
			requests.push(required);

			return isAllowed;
		},
	};
	const storage = {
		sync: { set: async (values: unknown) => writes.push(values) },
	};
	Object.defineProperty(globalThis, "browser", {
		configurable: true,
		value: { permissions, storage },
	});

	return { requests, writes };
}

test("メディア保存の初回有効化でサイトと配信リストの権限を一度に要求する", async () => {
	const { requests, writes } = setup(true);
	const granted = await hasPermissions(feature);
	await enableFeature(feature, granted);
	expect(requests).toEqual([
		{
			origins: ["https://*/*", "http://*/*"],
			permissions: [
				"downloads",
				"webRequest",
				"webRequestBlocking",
				"webRequestFilterResponse",
			],
		},
	]);
	expect(writes).toEqual([{ [feature.id]: true }]);
});

test("旧版の基本権限だけでは有効にならず、拒否時も設定を書き込まない", async () => {
	const { writes } = setup(false);
	const granted = await hasPermissions(feature);
	expect(granted).toBe(false);
	await expect(enableFeature(feature, granted)).rejects.toThrow(
		"権限が必要です",
	);
	expect(writes).toHaveLength(0);
});
