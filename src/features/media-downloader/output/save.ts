import { downloads } from "@adapter/media/downloads";
import { pipe } from "@adapter/media/pipe";
import { convert, type Source } from "../stream/convert";
import { temporary } from "./temporary";

const pollMs = 300;
const wait = () => new Promise<void>((resolve) => setTimeout(resolve, pollMs));

interface Transfer {
	filename: string;
	controller: AbortController;
	progress: (size: number) => void;
	paused: () => boolean;
}

function writer(source: Source, task: Transfer) {
	const output = { size: 0, complete: false };

	async function run(
		write: (bytes: Uint8Array<ArrayBuffer>) => void | Promise<void>,
		manifest: string,
	) {
		const bytes = await convert(source, {
			manifest,
			write: async (chunk) => {
				while (task.paused() && !source.signal.aborted) {
					await wait();
				}

				source.signal.throwIfAborted();
				await write(chunk);
				output.size += chunk.byteLength;
				task.progress(output.size);
			},
		});

		if (!bytes || output.size !== bytes) {
			throw Error("動画の出力が不完全です");
		}

		output.complete = true;
	}

	return { output, run };
}

async function verify(
	id: number,
	{
		output,
		signal,
	}: { output: ReturnType<typeof writer>["output"]; signal: AbortSignal },
) {
	while (!signal.aborted) {
		const [file] = await downloads().search({ id });

		if (!file || file.state === "interrupted") {
			break;
		}

		if (file.state === "complete") {
			if (!output.complete || output.size !== file.fileSize) {
				await downloads().removeFile(id);
				throw new DOMException(
					"MP4の出力が不完全なため保存できませんでした",
					"MediaError",
				);
			}

			return;
		}

		await wait();
	}

	signal.throwIfAborted();
	throw new DOMException(
		"ブラウザーでダウンロードが中断されました",
		"MediaError",
	);
}

async function open(source: Source, task: Transfer) {
	const { output, run } = writer(source, task);
	const manifest = source.selection.lists?.get(source.url);

	if (manifest) {
		const channel = await temporary((file) =>
			run((chunk) => file.write(chunk), manifest),
		);

		return { output, channel };
	}

	const channel = pipe(source.url, {
		shouldUseLogin: source.selection.loginOrigin === new URL(source.url).origin,
		run: async (stream, text) => {
			await run((chunk) => stream.write(chunk), text);
			stream.close();
		},
		fail: (error) => task.controller.abort(error),
	});

	return { output, channel: { ...channel, url: source.url } };
}

export async function save(source: Source, task: Transfer) {
	const { output, channel } = await open(source, task);
	const current: { id?: number } = {};

	function cancel() {
		if (current.id !== undefined) {
			void downloads()
				.cancel(current.id)
				.catch(() => {});
		}
	}

	source.signal.addEventListener("abort", cancel);

	try {
		source.signal.throwIfAborted();
		current.id = await downloads()
			.download({
				url: channel.url,
				headers: channel.headers,
				filename: task.filename,
				conflictAction: "uniquify",
			})
			.catch(() => {
				throw new DOMException(
					"ダウンロードを開始できませんでした。保存先を確認してください",
					"MediaError",
				);
			});

		await verify(current.id, { output, signal: source.signal });
	} catch (error) {
		if (source.signal.aborted) {
			cancel();
			throw source.signal.reason;
		}

		task.controller.abort(error);
		throw error;
	} finally {
		source.signal.removeEventListener("abort", cancel);
		await channel.dispose();
	}
}
