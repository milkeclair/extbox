import { mediaUrl } from "../../detect/url";
import { timeline } from "./timeline";

function expand(template: string, fields: Record<string, string>) {
	const maxDigits = 15;

	return template.replace(
		/\$\$|\$(RepresentationID|Bandwidth|Time|Number)(?:%0(\d+)d)?\$/g,
		(match: string, ...parts: string[]) => {
			const [key, digits] = parts;

			if (match === "$$") {
				return "$";
			}

			const length = Number(digits ?? 0);

			if (length > maxDigits) {
				throw Error("セグメント番号が不正です");
			}

			const value =
				key === "RepresentationID" ? fields.representation : fields[key];

			return value.padStart(length, "0");
		},
	);
}

function source(nodes: Element[], url: string) {
	return nodes.reduce((base, node) => {
		const path = [...node.children]
			.find((child) => child.localName === "BaseURL")
			?.textContent?.trim();

		return path ? mediaUrl(path, base).href : base;
	}, url);
}

export function segments(
	nodes: Element[],
	{ url, seconds }: { url: string; seconds: number },
) {
	const templates = nodes.flatMap((node) =>
		[...node.children].filter((child) => child.localName === "SegmentTemplate"),
	);
	const template = templates.at(-1);
	const rep = nodes.at(-1);
	const init = template?.getAttribute("initialization");
	const media = template?.getAttribute("media");

	if (!rep || !template || !init || !media) {
		throw Error("このDASH形式には対応していません");
	}

	const base = source(nodes, url);
	const scale = Number(template.getAttribute("timescale") ?? 1);
	const first = Number(template.getAttribute("startNumber") ?? 1);
	const id = rep.getAttribute("id") ?? "";
	const bandwidth = rep.getAttribute("bandwidth") ?? "0";

	if (
		!Number.isSafeInteger(scale) ||
		scale < 1 ||
		!Number.isSafeInteger(first)
	) {
		throw Error("時間情報が不正です");
	}

	const list = timeline(template, seconds * scale);
	const path = (value: string, index = 0) =>
		mediaUrl(
			expand(value, {
				representation: id,
				Bandwidth: bandwidth,
				Number: String(first + index),
				Time: String(list[index]?.time ?? 0),
			}),
			base,
		).href;
	const duration = Math.ceil(
		list.reduce((max, item) => Math.max(max, item.duration), 0) / scale,
	);

	return [
		"#EXTM3U",
		"#EXT-X-VERSION:7",
		`#EXT-X-TARGETDURATION:${duration}`,
		`#EXT-X-MAP:URI="${path(init)}"`,
		...list.flatMap((item, index) => [
			`#EXTINF:${item.duration / scale},`,
			path(media, index),
		]),
		"#EXT-X-ENDLIST",
	].join("\n");
}
