import { convert, type Source } from "../stream/convert";
import { pipe } from "./pipe";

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

	async function run(stream: browser.webRequest.StreamFilter) {
		const bytes = await convert(source, async (chunk) => {
			while (task.paused() && !source.signal.aborted) {
				await wait();
			}

			source.signal.throwIfAborted();
			stream.write(chunk);
			output.size += chunk.byteLength;
			task.progress(output.size);
		});

		if (!bytes || output.size !== bytes) {
			throw Error("動画の出力が不完全です");
		}

		output.complete = true;
		stream.close();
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
		const [file] = await browser.downloads.search({ id });

		if (!file || file.state === "interrupted") {
			break;
		}

		if (file.state === "complete") {
			if (!output.complete || output.size !== file.fileSize) {
				await browser.downloads.removeFile(id);
				break;
			}

			return;
		}

		await wait();
	}

	throw Error("保存を完了できませんでした");
}

export async function save(source: Source, task: Transfer) {
	const { output, run } = writer(source, task);
	const channel = pipe(source.url, {
		run,
		fail: () => task.controller.abort(),
	});

	const current: { id?: number } = {};

	function cancel() {
		if (current.id !== undefined) {
			void browser.downloads.cancel(current.id).catch(() => {});
		}
	}

	source.signal.addEventListener("abort", cancel);

	try {
		current.id = await browser.downloads.download({
			url: source.url,
			headers: channel.headers,
			filename: task.filename,
			conflictAction: "uniquify",
		});

		await verify(current.id, { output, signal: source.signal });
	} catch (error) {
		if (source.signal.aborted) {
			cancel();
		} else {
			task.controller.abort();
		}

		throw error;
	} finally {
		source.signal.removeEventListener("abort", cancel);
		channel.dispose();
	}
}
