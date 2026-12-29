import { sitePattern } from "@extension/site/pattern";

type Filter = browser.webRequest.StreamFilter;
interface Handler {
	run: (stream: Filter) => Promise<void>;
	fail: (error: unknown) => void;
}

const success = 200;
const name = "X-Extbox-Download";
const filterError =
	"ダウンロードを開始できません。配信保存の権限を確認してください";

function received(
	response: browser.webRequest._OnHeadersReceivedDetails,
	{ active, handler }: { active: { id: string }; handler: Handler },
) {
	if (response.requestId !== active.id) {
		return;
	}

	if (response.statusCode !== success) {
		handler.fail(
			new DOMException(
				`配信元への接続に失敗しました（HTTP ${response.statusCode}）`,
				"MediaError",
			),
		);

		return { cancel: true };
	}

	return {
		responseHeaders: response.responseHeaders?.filter(
			(header) =>
				!/^content-(?:encoding|length|disposition|range)$/i.test(header.name),
		),
	};
}

function requests(url: string): browser.webRequest.RequestFilter {
	return {
		urls: [sitePattern(new URL(url))],
		types: ["other"],
		tabId: -1,
	};
}

function attach(id: string, handler: Handler) {
	const stream = browser.webRequest.filterResponseData(id);
	stream.onerror = () =>
		handler.fail(
			new DOMException("ダウンロードへの書き込みに失敗しました", "MediaError"),
		);
	// 元の再生リストは保存先に混ぜない。
	stream.ondata = () => {};
	stream.onstop = () => {
		void handler.run(stream).catch(handler.fail);
	};
}

export function pipe(url: string, handler: Handler) {
	const token = crypto.randomUUID();

	const scope = requests(url);
	const active = { id: "" };

	function before(request: browser.webRequest._OnBeforeSendHeadersDetails) {
		const headers = request.requestHeaders ?? [];
		const marker = headers.find(
			(header) =>
				header.name.toLowerCase() === name.toLowerCase() &&
				header.value === token,
		);

		if (!marker) {
			return;
		}

		if (request.url !== url || active.id) {
			return { cancel: true };
		}

		try {
			active.id = request.requestId;
			attach(active.id, handler);
		} catch {
			handler.fail(new DOMException(filterError, "MediaError"));

			return { cancel: true };
		}

		// 保存要求の識別子は配信元に送信しない。
		return { requestHeaders: headers.filter((header) => header !== marker) };
	}

	const headers = (response: browser.webRequest._OnHeadersReceivedDetails) =>
		received(response, { active, handler });

	const api = browser.webRequest;
	api.onBeforeSendHeaders.addListener(before, scope, [
		"requestHeaders",
		"blocking",
	]);
	api.onHeadersReceived.addListener(headers, scope, [
		"responseHeaders",
		"blocking",
	]);

	return {
		headers: [{ name, value: token }],
		dispose() {
			api.onBeforeSendHeaders.removeListener(before);
			api.onHeadersReceived.removeListener(headers);
		},
	};
}
