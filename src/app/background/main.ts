import type { Feature } from "@core/feature/define";
import { listenMenus } from "@core/menu/listen";
import { registerMenu } from "@core/menu/register";
import { hasPermissions } from "@core/permission/has";
import { readEffectiveSettings } from "@core/settings/effective";
import { applyShortcuts } from "@core/shortcut/browser/apply";
import { shortcutKey } from "@core/shortcut/browser/key";
import { listenCommands } from "@core/shortcut/browser/listen";
import { features } from "@generated/features";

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
	const activeIds = new Set<string>();

	for (const feature of features) {
		try {
			const active =
				settings[feature.id] === true && (await hasPermissions(feature));

			if (active) activeIds.add(feature.id);
			updateBackground(feature, active);
			if (active && settings.menus) registerMenu(feature);
			await updateContentScript(feature, active, registered.has(feature.id));
		} catch (error) {
			console.error(feature.id, error);
		}
	}

	await applyShortcuts(features, activeIds, settings);
}

// 設定変更と権限変更が続いても、メニューの削除と再登録が重ならないようにする。
function refresh() {
	navigator.locks.request("extbox:refresh", reconcile).catch(console.error);
}

listenMenus();
listenCommands();

// テキストの入力ごとにメニューとスクリプトを登録し直さない。
browser.storage.sync.onChanged.addListener((changes) => {
	if (
		Object.keys(changes).some(
			(key) =>
				key === "menus" ||
				shortcutKey.matches(key) ||
				features.some(({ id }) => id === key),
		)
	)
		refresh();
});
browser.storage.local.onChanged.addListener(refresh);
browser.permissions.onAdded.addListener(refresh);
browser.permissions.onRemoved.addListener(refresh);
browser.runtime.onInstalled.addListener(refresh);
browser.runtime.onStartup.addListener(refresh);

refresh();
