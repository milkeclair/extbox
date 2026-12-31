import type { PageContext } from "@contracts/media";
import {
	BufferSource,
	Conversion,
	CustomPathedSource,
	HLS_FORMATS,
	Input,
	Mp4OutputFormat,
	Output,
	StreamTarget,
} from "mediabunny";
import { mediaUrl } from "../detect/url";
import { checkPlaylist } from "./check";
import { choices } from "./choices";
import { fetchMedia } from "./fetch";
import { pagePart } from "./pagePart";

interface Selection {
	index: number;
	title: string;
	loginOrigin?: string;
	lists?: ReadonlyMap<string, string>;
	context?: PageContext;
}

export interface Source {
	url: string;
	selection: Selection;
	signal: AbortSignal;
	stopping: () => boolean;
	live: () => void;
}

// リダイレクト先の再生リストにある相対パスは、最後に応答したURLが基準になる。
function relocate(text: string, base: string) {
	return text
		.split(/\r?\n/)
		.map((line) => {
			if (line.startsWith("#")) {
				return line.replace(
					/(?<=URI=")[^"]+/g,
					(path) => mediaUrl(path, base).href,
				);
			}

			return line.trim() ? mediaUrl(line, base).href : line;
		})
		.join("\n");
}

async function read(
	path: string,
	{ source, files }: { source: Source; files: Map<string, string> },
) {
	const fixed = files.get(path);

	if (fixed !== undefined) {
		return new BufferSource(new TextEncoder().encode(fixed));
	}

	const cached = source.selection.lists?.get(path);

	if (
		cached?.trimStart().startsWith("#EXTM3U") &&
		(cached.includes("#EXT-X-ENDLIST") || cached.includes("#EXT-X-STREAM-INF:"))
	) {
		checkPlaylist(cached);

		return new BufferSource(new TextEncoder().encode(cached));
	}

	return fetchPart(path, source);
}

async function fetchPart(path: string, source: Source) {
	const response = await (pagePart(path, source) ??
		fetchMedia(path, {
			signal: source.signal,
			loginOrigin: source.selection.loginOrigin,
			stage: "配信データ",
		}));
	const raw = new Uint8Array(await response.arrayBuffer());
	const prefix = "#EXTM3U";
	const signature = new TextDecoder().decode(raw.subarray(0, prefix.length));

	if (signature.startsWith("#EXTM3U")) {
		const content = new TextDecoder().decode(raw);
		const text = response.redirected
			? relocate(content, response.url)
			: content;
		checkPlaylist(text);
		const isLive =
			text.includes("#EXTINF:") && !text.includes("#EXT-X-ENDLIST");

		if (isLive) {
			source.live();
		}

		const end = source.stopping() && isLive;

		return new BufferSource(
			new TextEncoder().encode(end ? `${text}\n#EXT-X-ENDLIST\n` : text),
		);
	}

	return new BufferSource(raw);
}

export async function convert(
	source: Source,
	{
		manifest,
		write,
	}: {
		manifest: string;
		write: (bytes: Uint8Array<ArrayBuffer>) => Promise<void>;
	},
) {
	const variant = choices(source.url, manifest)[source.selection.index];

	if (!variant || variant.title !== source.selection.title) {
		throw new DOMException(
			"音声の一覧が変わりました。配信を選び直してください",
			"MediaError",
		);
	}

	const input = new Input({
		formats: HLS_FORMATS,
		source: new CustomPathedSource(source.url, ({ path }) =>
			read(path, { source, files: variant.files }),
		),
	});
	const cursor = { position: 0 };
	const output = new Output({
		format: new Mp4OutputFormat({ fastStart: "fragmented" }),
		target: new StreamTarget(
			new WritableStream({
				async write(chunk) {
					if (chunk.position !== cursor.position) {
						throw Error("出力位置が連続していません");
					}

					await write(chunk.data);
					cursor.position += chunk.data.byteLength;
				},
			}),
		),
	});

	try {
		const conversion = await Conversion.init({
			input,
			output,
			tracks: "primary",
		});

		if (!conversion.isValid || conversion.discardedTracks.length) {
			throw new DOMException(
				"この映像または音声をMP4に変換できません",
				"MediaError",
			);
		}

		await conversion.execute();

		return cursor.position;
	} finally {
		input.dispose();
	}
}
