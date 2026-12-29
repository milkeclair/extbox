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

export interface Source {
	url: string;
	files: Map<string, string>;
	signal: AbortSignal;
	stopping: () => boolean;
	live: () => void;
}

async function read(path: string, source: Source) {
	const fixed = source.files.get(path);

	if (fixed !== undefined) {
		return new BufferSource(new TextEncoder().encode(fixed));
	}

	const response = await fetch(mediaUrl(path), {
		signal: source.signal,
		credentials: "omit",
		cache: "no-store",
		redirect: "error",
	});

	if (!response.ok) {
		throw Error("取得できませんでした");
	}

	const raw = new Uint8Array(await response.arrayBuffer());
	const prefix = "#EXTM3U";
	const signature = new TextDecoder().decode(raw.subarray(0, prefix.length));

	if (signature.startsWith("#EXTM3U")) {
		const text = new TextDecoder().decode(raw);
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
	write: (bytes: Uint8Array<ArrayBuffer>) => Promise<void>,
) {
	const input = new Input({
		formats: HLS_FORMATS,
		source: new CustomPathedSource(source.url, ({ path }) =>
			read(path, source),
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
			throw Error("すべてのトラックを保存できません");
		}

		await conversion.execute();

		return cursor.position;
	} finally {
		input.dispose();
	}
}
