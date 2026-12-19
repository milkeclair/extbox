import { listenCommands } from "../core/commands";
import { listenMenus, registerMenu } from "../core/menus";
import { allowed } from "../core/permissions";
import { read } from "../core/storage/sync";
import { features } from "../registry";

const running = new Map<string, undefined | (() => void)>();
async function reconcile() {
	const state = await read();
	await browser.menus.removeAll();
	const scripts = features.some((f) => f.matches?.length)
		? await browser.scripting.getRegisteredContentScripts()
		: [];
	for (const f of features) {
		try {
			const active = state[f.id] && (await allowed(f));
			if (active && f.background && !running.has(f.id))
				running.set(f.id, f.background());
			if (!active && running.has(f.id)) {
				running.get(f.id)?.();
				running.delete(f.id);
			}
			if (active && state.menus) registerMenu(f);
			if (!f.matches?.length) continue;
			const registered = scripts.some((s) => s.id === f.id);
			if (active && !registered)
				await browser.scripting.registerContentScripts([
					{ id: f.id, matches: f.matches, js: [`${f.id}.content.js`] },
				]);
			if (!active && registered)
				await browser.scripting.unregisterContentScripts({ ids: [f.id] });
		} catch (error) {
			console.error(f.id, error);
		}
	}
}
let pending = Promise.resolve();
function refresh() {
	pending = pending.then(reconcile).catch(console.error);
}
listenMenus();
listenCommands();
browser.storage.sync.onChanged.addListener(refresh);
browser.storage.local.onChanged.addListener(refresh);
browser.permissions.onAdded.addListener(refresh);
browser.permissions.onRemoved.addListener(refresh);
browser.runtime.onInstalled.addListener(refresh);
browser.runtime.onStartup.addListener(refresh);
refresh();
