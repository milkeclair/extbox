export function mount(
	id: string,
	setup: (root: ShadowRoot) => undefined | (() => void),
) {
	const host = document.createElement("div");
	const root = host.attachShadow({ mode: "closed" });

	const link = document.createElement("link");
	link.rel = "stylesheet";
	link.href = browser.runtime.getURL(`${id}.content.css`);
	root.append(link);

	const cleanup = setup(root);
	document.documentElement.append(host);

	function stop() {
		browser.storage.onChanged.removeListener(changed);
		host.remove();
		cleanup?.();
	}

	// スクリプトの登録を解除しても、開いているページの DOM は残る。
	function changed(
		changes: Record<string, { newValue?: unknown }>,
		area: string,
	) {
		const disabled = changes.disabled?.newValue;
		const disabledHere =
			area === "local" && Array.isArray(disabled) && disabled.includes(id);
		const disabledEverywhere =
			area === "sync" && changes[id]?.newValue === false;

		if (disabledHere || disabledEverywhere) stop();
	}

	browser.storage.onChanged.addListener(changed);
}
