import { listenCommands } from "../core/commands";
import type { Feature } from "../core/feature/defineFeature";
import { listenMenus, registerMenu } from "../core/menus";
import { hasPermissions } from "../core/permissions";
import { readEffectiveSettings } from "../core/storage/sync";
import { features } from "../registry";

const running = new Map<string, undefined | (() => void)>();

function updateBackground({ id, background }: Feature, active: boolean) {
	if (active) {
		if (background && !running.has(id)) running.set(id, background());
		return;
	}

	const cleanup = running.get(id);
	cleanup?.();
	running.delete(id);
}

async function registeredScriptIds() {
	if (!features.some((feature) => feature.matches?.length))
		return new Set<string>();
	const scripts = await browser.scripting.getRegisteredContentScripts();
	return new Set(scripts.map((script) => script.id));
}

async function updateContentScript(
	{ id, matches }: Feature,
	active: boolean,
	registered: boolean,
) {
	if (!matches?.length || active === registered) return;
	if (active) {
		await browser.scripting.registerContentScripts([
			{ id, matches, js: [`${id}.content.js`] },
		]);
	} else {
		await browser.scripting.unregisterContentScripts({ ids: [id] });
	}
}

async function reconcile() {
	const settings = await readEffectiveSettings();
	await browser.menus.removeAll();
	const registered = await registeredScriptIds();

	for (const feature of features) {
		try {
			const active = settings[feature.id] && (await hasPermissions(feature));
			updateBackground(feature, active);
			if (active && settings.menus) registerMenu(feature);
			await updateContentScript(feature, active, registered.has(feature.id));
		} catch (error) {
			console.error(feature.id, error);
		}
	}
}

// 設定変更と権限変更が続いても、メニューの削除と再登録が重ならないようにする。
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
