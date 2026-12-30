import type { PanelProps } from "@extension/feature/panel";
import { useEffect, useState } from "react";
import { collect } from "./detect/collect";
import type { page } from "./detect/page";
import { type Session, sessionKey } from "./detect/session";
import { List } from "./List";
import type { RequestSource } from "./stream/inspect";
import type { Selection } from "./transfer/listen";
import { canUseLogin } from "./transfer/login";

function useDetected(tabId: number, url: string) {
	const [session, setSession] = useState<Session>();
	const key = sessionKey(tabId);

	useEffect(() => {
		const storage = browser.storage.session;

		function changed(changes: Record<string, browser.storage.StorageChange>) {
			if (key in changes) {
				setSession(changes[key].newValue);
			}
		}

		storage.onChanged.addListener(changed);
		void storage.get(key).then((values) => setSession(values[key]));

		return () => storage.onChanged.removeListener(changed);
	}, [key]);

	return session?.page === url ? session.items : [];
}

export function Watch({
	result,
	open,
	run,
}: {
	open: (source: Selection) => void;
	result: Awaited<ReturnType<typeof page>>;
	run: PanelProps["run"];
}) {
	const { tab, items, protectedUrls } = result;
	const { id: tabId, url } = tab;
	const current = useDetected(tabId, url);

	const detected = current.filter((item) => !item.failedOnly);
	const visible = [...detected, ...items].filter(
		(item) => !protectedUrls.includes(item.url),
	);

	const media = collect(visible, result.pageTitle).filter(
		(item) => !result.unavailable.includes(item.url),
	);

	function select(source: RequestSource) {
		const pageOrigin = new URL(url).origin;
		const playback = current.find((item) => item.url === source.url)?.playback;

		open({
			tabId,
			source: canUseLogin(tab, source.url)
				? {
						page: { origin: pageOrigin, playback },
						url: source.url,
						filename: source.filename,
						loginTab: tabId,
					}
				: { ...source, page: { origin: pageOrigin, playback } },
		});
	}

	return (
		<List
			items={media}
			tabId={tabId}
			resources={result.resources}
			open={select}
			run={run}
		/>
	);
}
