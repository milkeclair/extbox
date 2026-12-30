import { type Capture, pending } from "./pending";

export function observe(url: URL) {
	const capture: Capture = pending.get(url.href) ?? {
		active: 0,
		sent: Promise.withResolvers<void>(),
		ambiguous: false,
		observed: [],
	};
	capture.active += 1;
	capture.ambiguous ||= capture.active > 1;
	pending.set(url.href, capture);

	function dispose() {
		capture.active -= 1;

		if (!capture.active) {
			pending.delete(url.href);
		}
	}

	async function flags() {
		// 速いエラー応答では、fetch の完了後に送信イベントが届くことがある。
		const waitMs = 150;

		if (!capture.observed.length && !capture.ambiguous) {
			await Promise.race([
				capture.sent.promise,
				new Promise((resolve) => setTimeout(resolve, waitMs)),
			]);
		}

		if (!capture.ambiguous && capture.observed.length === 1) {
			return capture.observed[0];
		}
	}

	return { dispose, flags };
}
