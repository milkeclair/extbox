import { reports } from "../diagnostics/reports";
import { save } from "../output/save";
import { inspect, type RequestSource } from "../stream/inspect";
import { saveAccess } from "./access";
import { authorize } from "./authorize";

const conversionFailure =
	"MP4の作成に失敗しました。映像または音声の形式が未対応の可能性があります";

type Phase = "loading" | "ready" | "saving" | "paused" | "finishing" | "failed";

export interface Progress {
	id: string;
	file: { name: string; choices: string[] };
	phase: Phase;
	output: { size: number; isLive: boolean };
	failure?: ReturnType<typeof failure>;
}

export type Action =
	"pause" | "resume" | "finish" | "cancel" | "close" | number;

function failure(
	error: unknown,
	{
		page,
		fallback,
		entry,
	}: {
		page?: RequestSource["page"];
		fallback: string;
		entry?: [string, string][];
	},
) {
	if (!(error instanceof DOMException) || error.name !== "MediaError") {
		return { message: fallback };
	}

	const report = reports.get(error);

	if (report?.comparison && page?.playback) {
		report.comparison.page = page.playback;
	}

	if (report?.comparison && entry) {
		report.fields.push(...entry, ["リストの再利用", "なし"]);
	}

	if (report && page) {
		report.fields.push([
			"閲覧ページとの比較",
			page.origin === report.origin ? "同一オリジン" : "別オリジン",
		]);
	}

	return { message: error.message, report };
}

function prepare(
	source: Omit<RequestSource, "filename">,
	{
		signal,
		progress,
	}: {
		signal: AbortSignal;
		progress: Pick<Progress, "file" | "phase" | "failure">;
	},
) {
	return authorize(source)
		.then(() => inspect(source, signal))
		.then(async (result) => {
			const shouldStart =
				result.titles.length === 1 &&
				(await browser.permissions.contains(saveAccess));
			progress.file.choices = result.titles;
			progress.phase = "ready";

			return { ...result, shouldStart };
		})
		.catch((error: unknown) => {
			progress.phase = "failed";
			progress.failure = failure(error, {
				page: source.page,
				fallback: "配信情報を読み取れません。配信形式を確認してください",
			});
		});
}

function controls(
	progress: Pick<Progress, "phase" | "output">,
	{
		controller,
		start,
	}: { controller: AbortController; start: (index: number) => Promise<void> },
) {
	return (action: Action) => {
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
	};
}

function initial(filename: string): Progress {
	return {
		id: crypto.randomUUID(),
		file: { name: filename, choices: [] },
		phase: "loading",
		output: { size: 0, isLive: false },
	};
}

function playback(page: RequestSource["page"]) {
	return {
		lists: page?.lists,
		observed: page?.observed,
		context: page?.context,
	};
}

export function job(request: RequestSource, complete: (id: string) => void) {
	const { filename, url, loginTab, page } = request;
	const controller = new AbortController();
	const progress = initial(filename);
	const prepared = prepare(request, { signal: controller.signal, progress });

	async function start(index: number) {
		const source = await prepared;

		if (
			!source ||
			progress.phase !== "ready" ||
			!source.titles[index] ||
			controller.signal.aborted
		) {
			return;
		}

		progress.phase = "saving";

		try {
			await authorize({ url, loginTab });
			await save(
				{
					url: source.url,
					selection: {
						title: source.titles[index],
						index,
						loginOrigin: source.loginOrigin,
						...playback(page),
					},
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
			complete(progress.id);
		} catch (error) {
			progress.phase = "failed";
			progress.failure = failure(error, {
				page: source.url === url ? page : undefined,
				entry: source.entry,
				fallback: conversionFailure,
			});
		}
	}

	void prepared.then((result) => (result?.shouldStart ? start(0) : undefined));

	const control = controls(progress, { controller, start });

	return { progress, control, loginTab };
}
