export function frames(
	root: HTMLElement,
	redraw: () => (() => void) | undefined,
) {
	const pending: { id: number; move?: () => void } = { id: 0 };
	const changes = new MutationObserver((records) => {
		// ページ自身の描画フレームで差し替わった項目を、元の幅で一度描画させない。
		if (
			pending.move &&
			records.some(
				(change) => change.target === root && change.addedNodes.length,
			)
		) {
			// 同じフレーム内に続くスクロールも反映するため、予約済みの更新は残す。
			pending.move = redraw();

			if (pending.move) {
				return;
			}
		}

		schedule();
	});

	function schedule() {
		pending.move = undefined;
		scroll();
	}

	function scroll() {
		if (!pending.id) {
			pending.id = requestAnimationFrame(update);
		}
	}

	function update() {
		pending.id = 0;

		if (pending.move) {
			pending.move();
			// translate の書き込みを次のレイアウト変更として扱わない。
			changes.takeRecords();

			return;
		}

		pending.move = redraw();

		if (pending.move) {
			window.addEventListener("scroll", scroll, {
				capture: true,
				passive: true,
			});
		} else {
			window.removeEventListener("scroll", scroll, { capture: true });
		}
	}

	function stop() {
		cancelAnimationFrame(pending.id);
		changes.disconnect();
		window.removeEventListener("scroll", scroll, { capture: true });
	}

	return { schedule, changes, update, stop };
}
