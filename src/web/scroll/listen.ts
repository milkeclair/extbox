export function bindScroll(signal: AbortSignal, changed: () => void) {
	const previous = { x: window.scrollX, y: window.scrollY };

	function scrolled(event: Event) {
		// 配置中にブラウザーのスクロール補正を戻した場合も、描画後に通知だけが届く。
		if (event.target === document) {
			if (previous.x === window.scrollX && previous.y === window.scrollY) {
				return;
			}

			previous.x = window.scrollX;
			previous.y = window.scrollY;
		}

		changed();
	}

	window.addEventListener("scroll", scrolled, { signal, capture: true });
}
