import { headerFlags } from "../diagnostics/headers";
import { pending as manifests } from "../diagnostics/pending";

const urls = ["http://*/*", "https://*/*"];

function record(request: browser.webRequest._OnSendHeadersDetails) {
	const capture = manifests.get(request.url);

	if (
		!capture ||
		request.type !== "xmlhttprequest" ||
		request.method !== "GET" ||
		!request.documentUrl?.startsWith(browser.runtime.getURL(""))
	) {
		return;
	}

	capture.observed.push(headerFlags(request.requestHeaders));
	capture.sent.resolve();
}

export function requests() {
	const pending = new Map<string, ReturnType<typeof headerFlags>>();

	function sent(request: browser.webRequest._OnSendHeadersDetails) {
		if (request.tabId === -1) {
			record(request);

			return;
		}

		if (
			request.tabId < 0 ||
			request.incognito ||
			request.method !== "GET" ||
			!request.documentUrl?.match(/^https?:\/\//)
		) {
			return;
		}

		if (/\.(m3u8|mpd)$/i.test(new URL(request.url).pathname)) {
			pending.set(request.requestId, headerFlags(request.requestHeaders));
		}
	}

	function forget({ requestId }: { requestId: string }) {
		pending.delete(requestId);
	}

	function take(id: string) {
		const flags = pending.get(id);
		pending.delete(id);

		return flags;
	}

	function subscribe(api: typeof browser.webRequest) {
		api.onSendHeaders.addListener(sent, { urls }, ["requestHeaders"]);
		api.onErrorOccurred.addListener(forget, { urls });
	}

	function clear() {
		browser.webRequest?.onSendHeaders.removeListener(sent);
		browser.webRequest?.onErrorOccurred.removeListener(forget);
		pending.clear();
	}

	return { subscribe, take, clear };
}
