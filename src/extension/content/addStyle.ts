export function addStyle({ css }: { css: string }) {
	const style = document.createElement("style");
	style.dataset.extbox = "";
	style.textContent = css;
	(document.head ?? document.documentElement).append(style);

	return () => style.remove();
}
