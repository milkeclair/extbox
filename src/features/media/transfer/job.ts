import { save } from "../output/save";
import { inspect } from "../stream/inspect";

type Phase =
	"loading" | "ready" | "saving" | "paused" | "finishing" | "done" | "failed";

export interface Progress {
	id: string;
	file: { name: string; choices: string[] };
	phase: Phase;
	output: { size: number; isLive: boolean };
	message: string;
}

export type Action =
	"pause" | "resume" | "finish" | "cancel" | "close" | number;

function failure(error: unknown, fallback: string) {
	return error instanceof DOMException && error.name === "MediaError"
		? error.message
		: fallback;
}

function prepare(
	url: string,
	{
		signal,
		progress,
	}: {
		signal: AbortSignal;
		progress: Pick<Progress, "file" | "phase" | "message">;
	},
) {
	return inspect(url, signal)
		.then((result) => {
			progress.file.choices = result.choices.map((choice) => choice.title);
			progress.phase = "ready";

			return result;
		})
		.catch((error: unknown) => {
			progress.phase = "failed";
			progress.message = failure(
				error,
				"配信情報を読み取れません。配信形式を確認してください",
			);
		});
}

function initial(filename: string): Progress {
	return {
		id: crypto.randomUUID(),
		file: { name: filename, choices: [] },
		phase: "loading",
		output: { size: 0, isLive: false },
		message: "",
	};
}

export function job(url: string, filename: string) {
	const controller = new AbortController();
	const progress = initial(filename);
	const prepared = prepare(url, { signal: controller.signal, progress });

	async function start(index: number) {
		if (progress.phase !== "ready" || !progress.file.choices[index]) {
			return;
		}

		progress.phase = "saving";
		const source = await prepared;

		if (!source) {
			return;
		}

		try {
			await save(
				{
					url: source.url,
					files: source.choices[index].files,
					signal: controller.signal,
					stopping: () => progress.phase === "finishing",
					live: () => {
						progress.output.isLive = true;
					},
				},
				{
					filename,
					controller,
					paused: () => progress.phase === "paused",
					progress: (size) => {
						progress.output.size = size;
					},
				},
			);
			progress.phase = "done";
		} catch (error) {
			progress.phase = "failed";
			progress.message = failure(
				error,
				"MP4の作成に失敗しました。映像または音声の形式が未対応の可能性があります",
			);
		}
	}

	function control(action: Action) {
		if (typeof action === "number") {
			void start(action);
		} else if (action === "cancel" || action === "close") {
			controller.abort();
		} else if (action === "finish" && progress.output.isLive) {
			progress.phase = "finishing";
		} else if (action === "pause" && progress.phase === "saving") {
			progress.phase = "paused";
		} else if (action === "resume" && progress.phase === "paused") {
			progress.phase = "saving";
		}
	}

	return { progress, control };
}
