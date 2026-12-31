import type { Hit } from "./session";

const maxBytes = 524288;
const success = 200;

function copy(id: string, finish: (text: string) => void) {
	const stream = browser.webRequest.filterResponseData(id);
	const decoder = new TextDecoder();
	const body = { size: 0, text: "" };

	stream.ondata = ({ data: chunk }) => {
		stream.write(chunk);
		body.size += chunk.byteLength;

		if (body.size > maxBytes) {
			stream.disconnect();

			return;
		}

		body.text += decoder.decode(chunk, { stream: true });
	};
	stream.onstop = () => {
		stream.close();
		const text = body.text + decoder.decode();

		if (
			/^\s*#EXTM3U/.test(text) &&
			/^(#EXT-X-ENDLIST|#EXT-X-STREAM-INF:)/m.test(text)
		) {
			finish(text);
		} else if (
			/^\s*(?:<\?xml[^>]*>\s*)?<MPD\b/.test(text) &&
			!/\btype=["']dynamic["']/.test(text)
		) {
			finish(text);
		}
	};
}

function eligible(response: browser.webRequest._OnHeadersReceivedDetails) {
	return (
		response.tabId >= 0 &&
		!response.incognito &&
		response.method === "GET" &&
		response.statusCode === success &&
		response.documentUrl?.match(/^https?:/) &&
		/\.(m3u8|mpd)$/i.test(new URL(response.url).pathname)
	);
}

export function capture(add: (tabId: number, item: Hit) => void) {
	const active = new Map<number, symbol>();
	function received(response: browser.webRequest._OnHeadersReceivedDetails) {
		const { tabId, requestId, url } = response;

		if (!eligible(response)) {
			return;
		}

		const document = active.get(tabId) ?? Symbol();
		active.set(tabId, document);

		copy(requestId, (manifest) => {
			if (active.get(tabId) === document) {
				add(tabId, {
					url,
					kind: manifest.trimStart().startsWith("#") ? "hls" : "dash",
					manifest,
				});
			}
		});
	}

	function enable() {
		const event = browser.webRequest.onHeadersReceived;

		if (!event.hasListener(received)) {
			event.addListener(
				received,
				{
					urls: [
						"http://*/*.m3u8*",
						"https://*/*.m3u8*",
						"http://*/*.mpd*",
						"https://*/*.mpd*",
					],
				},
				["blocking"],
			);
		}
	}

	function clear() {
		active.clear();
		browser.webRequest?.onHeadersReceived.removeListener(received);
	}

	return { enable, clear, forget: (id: number) => active.delete(id) };
}
