import { collect } from "./collect";
import { network } from "./network";
import { permissions } from "./permissions";
import { type Session, sessionKey } from "./session";

const prefix = sessionKey("");

function listen(session: Session) {
	const { tabId, origin } = session;
	const key = sessionKey(tabId);
	const found = new Map(session.items?.map((item) => [item.url, item]));
	const limit = 300;

	function received(response: browser.webRequest._OnHeadersReceivedDetails) {
		const candidate = network(response, origin);

		if (!candidate) {
			return;
		}

		const [item] = collect([candidate]);

		if (!item || found.has(item.url)) {
			return;
		}

		found.set(item.url, item);
		const items = [...found.values()].slice(-limit);

		if (found.size > limit) {
			found.delete(found.keys().next().value ?? "");
		}

		void browser.storage.session.set({ [key]: { ...session, items } });
	}

	const event = browser.webRequest.onHeadersReceived;
	event.addListener(received, { tabId, urls: ["http://*/*", "https://*/*"] }, [
		"responseHeaders",
	]);

	return () => event.removeListener(received);
}

async function authorized(key: string) {
	const session: Session | undefined = (await browser.storage.session.get(key))[
		key
	];

	if (!session) {
		return;
	}

	const pendingMs = 60000;
	const expired = !session.items && Date.now() - session.created > pendingMs;
	const granted = await browser.permissions.contains(
		permissions(session.origin),
	);

	if (!expired && granted) {
		return session;
	}

	if (session.items || expired) {
		await browser.storage.session.remove(key);
	}
}

function subscriptions() {
	const active = new Map<string, { origin: string; close: () => void }>();

	function stop(key: string) {
		active.get(key)?.close();
		active.delete(key);
	}

	async function sync(key: string) {
		const session = await authorized(key);

		if (!session) {
			stop(key);

			return;
		}

		if (!active.has(key)) {
			active.set(key, { origin: session.origin, close: listen(session) });
		}

		if (!session.items) {
			await browser.storage.session.set({ [key]: { ...session, items: [] } });
		}
	}

	function removed(tabId: number) {
		const key = sessionKey(tabId);
		stop(key);
		void browser.storage.session.remove(key);
	}

	function navigated(tabId: number, change: browser.tabs._OnUpdatedChangeInfo) {
		const target = active.get(sessionKey(tabId));

		if (target && change.status === "complete") {
			void browser.tabs.get(tabId).then(
				(tab) => {
					if (!tab.url?.startsWith(`${target.origin}/`)) {
						removed(tabId);
					}
				},
				() => removed(tabId),
			);
		}
	}

	return { sync, stop, active, removed, navigated };
}

export function watch() {
	const { sync, stop, active, removed, navigated } = subscriptions();

	function changed(changes: Record<string, browser.storage.StorageChange>) {
		for (const [key, change] of Object.entries(changes)) {
			if (!key.startsWith(prefix)) {
				continue;
			}

			if (!change.newValue) {
				stop(key);
			} else if (!change.newValue.items) {
				stop(key);
				void sync(key);
			}
		}
	}

	async function restore() {
		const keys = await browser.storage.session.getKeys();

		for (const key of keys.filter((key) => key.startsWith(prefix))) {
			await sync(key);
		}
	}

	browser.tabs.onUpdated.addListener(navigated);
	browser.storage.session.onChanged.addListener(changed);
	browser.tabs.onRemoved.addListener(removed);
	browser.permissions.onAdded.addListener(restore);
	browser.permissions.onRemoved.addListener(restore);
	void restore();

	return () => {
		browser.tabs.onUpdated.removeListener(navigated);
		browser.storage.session.onChanged.removeListener(changed);
		browser.tabs.onRemoved.removeListener(removed);
		browser.permissions.onAdded.removeListener(restore);
		browser.permissions.onRemoved.removeListener(restore);

		for (const key of active.keys()) {
			stop(key);
			void browser.storage.session.remove(key);
		}
	};
}
