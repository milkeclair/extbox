import { mediaUrl } from "../detect/url";

export async function sourceUrl() {
	const key = `media:${location.hash.slice(1)}`;
	const entry: unknown = (await browser.storage.session.get(key))[key];
	await browser.storage.session.remove(key);

	if (
		!entry ||
		typeof entry !== "object" ||
		!("url" in entry) ||
		typeof entry.url !== "string"
	) {
		throw Error("ポップアップから配信を選び直してください");
	}

	const url = mediaUrl(entry.url);
	const filename =
		"filename" in entry && typeof entry.filename === "string"
			? entry.filename
			: "media.mp4";

	return { url: url.href, filename };
}
