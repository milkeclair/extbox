// translate に追従するブラウザのスクロール補正だけを同期描画中に戻す。
export function scrollPosition() {
	const { scrollX: left, scrollY: top } = window;

	return () => {
		if (window.scrollX !== left || window.scrollY !== top) {
			window.scrollTo({ left, top, behavior: "instant" });
		}
	};
}
