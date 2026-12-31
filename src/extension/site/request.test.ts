import { afterEach, expect, mock, test } from "bun:test";
import { activateSite } from "./activate";
import { pendingKey } from "./pendingKey";
import { requestSite } from "./request";
import { allowedSites } from "./sites";

const key = pendingKey("https://example.com/*");
const original = Object.getOwnPropertyDescriptor(globalThis, "browser");
const request = {
	id: "editor",
	pattern: "https://example.com/*",
	tabId: 7,
	action: "remember",
};

afterEach(() => {
	if (original) {
		Object.defineProperty(globalThis, "browser", original);
	} else {
		Reflect.deleteProperty(globalThis, "browser");
	}
});

function setup(url = "https://example.com/page") {
	const decision = Promise.withResolvers<boolean>();
	const session: Record<string, unknown> = {};
	const origins: string[] = [];
	const grant = () => origins.push(request.pattern);

	const saved: Record<string, unknown> = {};
	const sendMessage = mock(async () => true);
	const api = {
		permissions: {
			request: () => decision.promise,
			contains: async ({ origins: requested }: { origins: string[] }) =>
				requested.every((site) => origins.includes(site)),
		},
		storage: {
			session: {
				get: async () => session,
				set: async (values: Record<string, unknown>) =>
					Object.assign(session, values),
				remove: async (name: string) => Reflect.deleteProperty(session, name),
			},
			local: {
				get: async () => saved,
				set: async (values: Record<string, unknown>) =>
					Object.assign(saved, values),
			},
		},
		tabs: { get: async () => ({ url }), sendMessage },
	};

	Object.defineProperty(globalThis, "browser", {
		value: api,
		configurable: true,
	});

	return { decision, sendMessage, grant };
}

test("許可後にサイトを記録し、操作したタブに現在の配置の保存を依頼する", async () => {
	const { decision, sendMessage, grant } = setup();
	const pending = requestSite(request);
	expect(await allowedSites(request.id)).toEqual([]);

	grant();
	decision.resolve(true);
	await pending;
	await activateSite(key);

	expect(await allowedSites(request.id)).toEqual([request.pattern]);
	expect(sendMessage).toHaveBeenCalledWith(
		request.tabId,
		{ id: request.id, action: request.action },
		{ frameId: 0 },
	);
});

test("拒否したサイトの自動復元は有効にならない", async () => {
	const { decision, sendMessage, grant } = setup();
	decision.resolve(false);
	await requestSite(request);
	grant();
	await activateSite(key);

	expect(await allowedSites(request.id)).toEqual([]);
	expect(sendMessage).not.toHaveBeenCalled();
});

test("許可中にタブが別サイトへ移った場合は元のサイトだけを登録する", async () => {
	const { decision, sendMessage, grant } = setup("https://other.example/");
	grant();
	decision.resolve(true);
	await requestSite(request);
	await activateSite(key);

	expect(await allowedSites(request.id)).toEqual([request.pattern]);
	expect(sendMessage).not.toHaveBeenCalled();
});

test("ポップアップが許可結果を受け取れなくても背景で一度だけ保存する", async () => {
	const { sendMessage, grant } = setup();
	void requestSite(request);
	await activateSite(key);
	expect(sendMessage).not.toHaveBeenCalled();

	grant();
	await activateSite(key);
	await activateSite(key);

	expect(await allowedSites(request.id)).toEqual([request.pattern]);
	expect(sendMessage).toHaveBeenCalledTimes(1);
});
