import { readPage } from "@adapter/media/read";
import type { PageContext } from "@contracts/media";
import { mediaUrl } from "../detect/url";
import type { Source } from "./convert";

async function read(
	url: URL,
	{ context, signal }: { context: PageContext; signal: AbortSignal },
) {
	signal.throwIfAborted();
	const result = await readPage(url, context);
	signal.throwIfAborted();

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

	if (!context || !manifest) {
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
