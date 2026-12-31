import { capture } from "@adapter/media/capture";
import { initiator } from "@adapter/media/initiator";
import { cache } from "./cache";
import { collect } from "./collect";
import { network } from "./network";

const urls = ["https://*/*", "http://*/*"];

function detect(response: browser.webRequest._OnHeadersReceivedDetails) {
	if (response.tabId < 0 || response.incognito) {
		return;
	}

	const candidate = network({ ...response, documentUrl: initiator(response) });

	if (!candidate) {
		return;
	}

	const [item] = collect([candidate]);

	if (!item) {
		return;
	}

	const { url, kind, bytes } = item;
	const failure = 400;

	return response.statusCode >= failure
		? { url, kind, invalidate: true }
		: { url, kind, bytes };
}

export function watch() {
	const results = cache();
	const lists = capture(results.add);
	const ready = Promise.withResolvers<void>();
	const enabled = { current: false };

	function received(response: browser.webRequest._OnHeadersReceivedDetails) {
		const item = detect(response);

		if (item) {
			void ready.promise.then(() => {
				if (enabled.current) {
					results.add(response.tabId, item);
				}
			});
		}
	}

	function forget(id: number) {
		lists.forget(id);
		results.forget(id);
	}

	function loading({ tabId }: browser.webRequest._OnBeforeRequestDetails) {
		forget(tabId);
	}

	function subscribe() {
		const api = browser.webRequest;

		if (api && !api.onHeadersReceived.hasListener(received)) {
			api.onHeadersReceived.addListener(received, { urls }, [
				"responseHeaders",
			]);
			api.onBeforeRequest.addListener(loading, { urls, types: ["main_frame"] });
			browser.tabs.onRemoved.addListener(forget);
		}
	}

	subscribe();

	return (isActive: boolean) => {
		enabled.current = isActive;
		ready.resolve();

		if (isActive) {
			subscribe();
			lists.enable();

			return;
		}

		lists.clear();

		browser.webRequest?.onHeadersReceived.removeListener(received);
		browser.webRequest?.onBeforeRequest.removeListener(loading);
		browser.tabs.onRemoved.removeListener(forget);
		void results.clear();
	};
}
