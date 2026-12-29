import { sitePattern } from "@extension/site/pattern";
import { collect, type Media } from "./collect";
import { kind } from "./kind";

interface Watch {
	tabId: number;
	origin: string;
	signal: AbortSignal;
	update: (items: Media[]) => void;
}

export async function watch({ tabId, origin, signal, update }: Watch) {
	const access: browser.permissions.Permissions = {
		origins: [sitePattern(new URL(origin))],
		permissions: ["webRequest"],
	};
	const granted = await browser.permissions
		.request(access)
		.catch(() => browser.permissions.contains(access));

	if (!granted) {
		throw Error("対象サイトへのアクセスが必要です");
	}

	signal.throwIfAborted();
	const found = new Map<string, Media>();
	const success = 200;
	const partial = 206;

	function received(response: browser.webRequest._OnHeadersReceivedDetails) {
		if (
			!response.documentUrl?.startsWith(`${origin}/`) ||
			![success, partial].includes(response.statusCode)
		) {
			return;
		}

		const mime = response.responseHeaders?.find(
			(header) => header.name.toLowerCase() === "content-type",
		)?.value;
		const type = kind(response.url, mime);

		if (!type || found.has(response.url)) {
			return;
		}

		const [item] = collect([{ url: response.url, kind: type }]);

		if (item) {
			found.set(item.url, item);
			update([...found.values()]);
		}
	}

	const event = browser.webRequest.onHeadersReceived;
	event.addListener(received, { tabId, urls: ["https://*/*", "http://*/*"] }, [
		"responseHeaders",
	]);
	signal.addEventListener("abort", () => event.removeListener(received), {
		once: true,
	});
}
