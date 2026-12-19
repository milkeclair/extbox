import { execute } from "../core/feature/lifecycle";
import { allowed } from "../core/permissions";
import { read } from "../core/storage/sync";
import { features } from "../registry";

async function reconcile() {
	const state = await read();
	await browser.menus.removeAll();
	const scripts = features.some((f) => f.matches?.length)
		? await browser.scripting.getRegisteredContentScripts()
		: [];
	for (const f of features) {
		const active = state[f.id] && (await allowed(f));
		if (active && state.menus && f.action)
			browser.menus.create({
				id: f.id,
				title: f.action.title,
				contexts: ["page", "link"],
				documentUrlPatterns: ["http://*/*", "https://*/*"],
			});
		if (!f.matches?.length) continue;
		const registered = scripts.some((s) => s.id === f.id);
		if (active && !registered)
			await browser.scripting.registerContentScripts([
				{ id: f.id, matches: f.matches, js: [`${f.id}.content.js`] },
			]);
		if (!active && registered)
			await browser.scripting.unregisterContentScripts({ ids: [f.id] });
	}
}
let pending = Promise.resolve();
function refresh() {
	pending = pending.then(reconcile).catch(console.error);
}
browser.menus.onClicked.addListener((info) => {
	const f = features.find((f) => f.id === info.menuItemId);
	if (f) execute(f, info.linkUrl ?? info.pageUrl).catch(console.error);
});
browser.storage.sync.onChanged.addListener(refresh);
browser.storage.local.onChanged.addListener(refresh);
browser.permissions.onAdded.addListener(refresh);
browser.permissions.onRemoved.addListener(refresh);
browser.runtime.onInstalled.addListener(refresh);
browser.runtime.onStartup.addListener(refresh);
refresh();
