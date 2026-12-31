import type { PageContext, StartTransfers } from "@contracts/media";
import type { rpc } from "./rpc";

const documentPath = "offscreen.html";
const channel = "media";

async function open() {
	return navigator.locks.request("extbox:offscreen", async () => {
		if (!(await browser.offscreen.hasDocument())) {
			await browser.offscreen.createDocument({
				url: documentPath,
				reasons: ["BLOBS", "DOM_PARSER"],
				justification: "選択した配信を解析し、MP4の一時ファイルを作成します",
			});
		}

		return true;
	});
}

async function read(context: PageContext, url: string) {
	const { tabId } = context;
	const tab = await browser.tabs.get(tabId);

	if (tab.incognito || tab.url?.split("#")[0] !== context.url) {
		return "moved";
	}

	await browser.scripting.executeScript({
		target: { tabId },
		files: ["media-reader.js"],
	});

	return browser.tabs.sendMessage(
		tabId,
		{ service: "extbox-page-read", url, page: context.url },
		{ frameId: 0 },
	);
}

async function handle(message: Parameters<typeof rpc>[0]) {
	switch (message.op) {
		case "tab":
			return browser.tabs.get(message.id);
		case "fetch":
			return read(message.context, message.url);
		case "download": {
			if (!message.url.startsWith(`blob:${browser.runtime.getURL("")}`)) {
				throw Error("不正な保存元です");
			}

			return browser.downloads.download({
				url: message.url,
				filename: message.filename,
				conflictAction: "uniquify",
			});
		}
		case "search":
			return browser.downloads.search({ id: message.id });
		case "cancel":
			return browser.downloads.cancel(message.id);
		case "remove":
			return browser.downloads.removeFile(message.id);
	}
}

export const startTransfers: StartTransfers = () => {
	const ready = Promise.withResolvers<void>();
	const access = { active: false };
	browser.runtime.onMessage.addListener((message, sender) => {
		if (message?.service !== channel || sender.id !== browser.runtime.id) {
			return;
		}

		if (
			message.op === "open" &&
			sender.url === browser.runtime.getURL("popup.html")
		) {
			return ready.promise.then(() => access.active && open());
		}

		if (sender.url === browser.runtime.getURL(documentPath)) {
			return ready.promise.then(() =>
				access.active ? handle(message) : undefined,
			);
		}
	});

	return (isActive) => {
		access.active = isActive;
		ready.resolve();

		void browser.runtime
			.sendMessage({ service: "media-enabled", isActive })
			.catch(() => undefined);
	};
};
