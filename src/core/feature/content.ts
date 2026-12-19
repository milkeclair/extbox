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
	function changed(
		changes: Record<string, browser.storage.StorageChange>,
		area: string,
	) {
		if (
			(area === "sync" && changes[id]?.newValue === false) ||
			(area === "local" && changes.disabled?.newValue?.includes(id))
		)
			stop();
	}
	browser.storage.onChanged.addListener(changed);
}
