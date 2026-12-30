import { mediaUrl } from "../detect/url";
import type { Source } from "./convert";

export interface PageContext {
	tabId: number;
	url: string;
}

async function request(page: string, path: string) {
	if (location.href.split("#")[0] !== page) {
		return "moved";
	}

	const response = await fetch(path, {
		mode: "cors",
		credentials: "omit",
		redirect: "error",
		cache: "no-store",
	});

	return {
		status: response.status,
		bytes: response.ok ? await response.arrayBuffer() : undefined,
	};
}

async function read(
	url: URL,
	{ context, signal }: { context: PageContext; signal: AbortSignal },
) {
	signal.throwIfAborted();
	const [frame] = await browser.scripting
		.executeScript({
			target: { tabId: context.tabId },
			func: request,
			args: [context.url, url.href],
		})
		.catch(() => []);

	signal.throwIfAborted();
	const result = await frame?.result;

	if (result === "moved") {
		throw new DOMException(
			"元のタブでページが変わったため保存を中止しました",
			"MediaError",
		);
	}

	if (!result) {
		throw new DOMException(
			"ページから配信データを取得できませんでした（通信エラー、CORSなど）",
			"MediaError",
		);
	}

	if (!result.bytes) {
		throw new DOMException(
			`配信データの取得に失敗しました（HTTP ${result.status}）`,
			"MediaError",
		);
	}

	return new Response(result.bytes);
}

export function pagePart(
	path: string,
	source: Pick<Source, "selection" | "url" | "signal">,
) {
	const { context, lists } = source.selection;
	const manifest = lists?.get(source.url);

	if (!context || !manifest?.trimStart().startsWith("#EXTM3U")) {
		return;
	}

	const url = mediaUrl(path);

	if (
		url.origin !== new URL(source.url).origin ||
		url.origin === new URL(context.url).origin
	) {
		return;
	}

	return read(url, { context, signal: source.signal });
}
