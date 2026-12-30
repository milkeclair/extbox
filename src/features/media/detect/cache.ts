import { type Hit, type Session, sessionKey } from "./session";

const limit = 300;
const flushMs = 100;

function merge(previous: Session | undefined, batch: Session) {
	const items = new Map<string, Hit>();

	if (previous?.page === batch.page) {
		for (const item of previous.items) {
			items.set(item.url, item);
		}
	}

	const success = 200;
	const failure = 400;

	for (const item of batch.items) {
		const prior = items.get(item.url);

		if (item.manifest) {
			if (prior?.playback?.status === success) {
				prior.manifest = item.manifest;
			}
		} else if (item.playback && item.playback.status >= failure) {
			const failedOnly = !prior || prior.playback?.failedOnly;
			const playback = { ...item.playback, failedOnly };
			items.set(item.url, {
				...(prior ?? item),
				playback,
				manifest: undefined,
			});
		} else {
			items.set(item.url, item);
		}
	}

	return { page: batch.page, items: bounded([...items.values()]) };
}

function bounded(items: Hit[]) {
	const recent = items.slice(-limit);
	const budget = { remaining: 524288 };

	for (const item of recent.toReversed()) {
		if (item.manifest) {
			budget.remaining -= item.manifest.length;

			if (budget.remaining < 0) {
				delete item.manifest;
			}
		}
	}

	return recent;
}

export function cache() {
	const pending = new Map<number, Hit[]>();
	const storage = browser.storage.session;

	async function flush(tabId: number) {
		const batch = pending.get(tabId);

		if (!batch) {
			return;
		}

		const key = sessionKey(tabId);
		const [tab, stored] = await Promise.all([
			browser.tabs.get(tabId).catch(() => undefined),
			storage.get(key),
		]);

		if (pending.get(tabId) !== batch) {
			return;
		}

		pending.delete(tabId);

		if (tab?.url && /^https?:/.test(tab.url) && !tab.incognito) {
			const page = tab.url.split("#")[0];
			await storage.set({ [key]: merge(stored[key], { page, items: batch }) });
		}
	}

	function add(tabId: number, item: Hit) {
		const batch = pending.get(tabId);

		if (batch) {
			batch.push(item);

			return;
		}

		pending.set(tabId, [item]);
		setTimeout(() => void flush(tabId).catch(console.error), flushMs);
	}

	function forget(tabId: number) {
		pending.delete(tabId);
		void storage.remove(sessionKey(tabId));
	}

	async function clear() {
		pending.clear();
		const keys = await storage.getKeys();
		await storage.remove(keys.filter((key) => key.startsWith(sessionKey(""))));
	}

	return { add, forget, clear };
}
