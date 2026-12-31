import type { PageContext } from "@contracts/media";
import { readPage } from "./read";
export async function pageManifest(url: URL, context?: PageContext) {
	if (!context || url.origin === new URL(context.url).origin) {
		return;
	}

	const result = await readPage(url, context);

	if (!result || result === "moved" || !result.bytes) {
		throw new DOMException(
			"元のページから配信リストを読み込めませんでした",
			"MediaError",
		);
	}

	return new TextDecoder().decode(result.bytes);
}
