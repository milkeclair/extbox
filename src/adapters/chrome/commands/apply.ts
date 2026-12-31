import type { Commands } from "@contracts/commands";
import { shortcutSites } from "./origins";
import { registry } from "./registry";

const { id, bindings, ready } = registry;
const matches = shortcutSites;
async function install() {
	const api = browser.scripting;
	const scripts = await api.getRegisteredContentScripts({ ids: [id] });
	const allowed =
		bindings.size > 0 &&
		(await browser.permissions.contains({ origins: matches }));

	if (!allowed) {
		bindings.clear();
	}

	ready.resolve();

	if (allowed && !scripts.length) {
		await api.registerContentScripts([
			{ id, matches, js: ["commands.js"], runAt: "document_start" },
		]);
	} else if (!allowed && scripts.length) {
		await api.unregisterContentScripts({ ids: [id] });
	}

	if (!allowed && !scripts.length) {
		return;
	}

	const tabs = await browser.tabs.query({});

	await Promise.all(
		tabs.map(async (tab) => {
			if (tab.id === undefined) {
				return;
			}

			try {
				await browser.tabs.sendMessage(
					tab.id,
					{ channel: id, bindings: allowed ? [...bindings.values()] : [] },
					{ frameId: 0 },
				);
			} catch {
				if (allowed && tab.url?.match(/^https?:/)) {
					await api
						.executeScript({
							target: { tabId: tab.id },
							files: ["commands.js"],
						})
						.catch(() => undefined);
				}
			}
		}),
	);
}

export const apply: Commands["apply"] = async (entries) => {
	bindings.clear();

	for (const entry of entries) {
		if (entry.shortcut.length) {
			bindings.set(entry.name, entry);
		}
	}

	await install();
};
