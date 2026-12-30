import type { Observation } from "../diagnostics/reports";
import { cache } from "./cache";
import { collect } from "./collect";
import { network } from "./network";
import { requests } from "./requests";

const urls = ["https://*/*", "http://*/*"];

function detect(
	response: browser.webRequest._OnHeadersReceivedDetails,
	headers: Observation["headers"],
) {
	const candidate = network(response);

	if (!candidate) {
		return;
	}

	const [item] = collect([candidate]);

	if (!item) {
		return;
	}

	const { url, kind, bytes } = item;
	const playback =
		kind === "hls" || kind === "dash"
			? { status: response.statusCode, time: response.timeStamp, headers }
			: undefined;

	return { url, kind, bytes, playback };
}

export function watch() {
	const results = cache();
	const headers = requests();
	const ready = Promise.withResolvers<void>();
	const enabled = { current: false };

	function received(response: browser.webRequest._OnHeadersReceivedDetails) {
		if (response.tabId < 0 || response.incognito) {
			return;
		}

		const flags = headers.take(response.requestId);
		const item = detect(response, flags);

		if (item) {
			void ready.promise.then(() => {
				if (enabled.current) {
					results.add(response.tabId, item);
				}
			});
		}
	}

	function loading({ tabId }: browser.webRequest._OnBeforeRequestDetails) {
		results.forget(tabId);
	}

	function subscribe() {
		const api = browser.webRequest;

		if (api && !api.onHeadersReceived.hasListener(received)) {
			headers.subscribe(api);
			api.onHeadersReceived.addListener(received, { urls }, [
				"responseHeaders",
			]);
			api.onBeforeRequest.addListener(loading, { urls, types: ["main_frame"] });
			browser.tabs.onRemoved.addListener(results.forget);
		}
	}

	subscribe();

	return (isActive: boolean) => {
		enabled.current = isActive;
		ready.resolve();

		if (isActive) {
			subscribe();

			return;
		}

		headers.clear();
		browser.webRequest?.onHeadersReceived.removeListener(received);
		browser.webRequest?.onBeforeRequest.removeListener(loading);
		browser.tabs.onRemoved.removeListener(results.forget);
		void results.clear();
	};
}
