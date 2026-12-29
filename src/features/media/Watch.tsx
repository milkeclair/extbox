import type { PanelProps } from "@extension/feature/panel";
import { useEffect, useState } from "react";
import { collect } from "./detect/collect";
import type { page } from "./detect/page";
import { type Session, sessionKey } from "./detect/session";
import { List } from "./List";

export function Watch({
	result,
	open,
	run,
}: {
	open: (source: { url: string; filename: string }) => void;
	result: Awaited<ReturnType<typeof page>>;
	run: PanelProps["run"];
}) {
	const { tabId, url, items, protectedUrls } = result;
	const [session, setSession] = useState<Session>();
	const key = sessionKey(tabId);
	const current = session?.page === url ? session.items : [];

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

	const visible = [...current, ...items].filter(
		(item) => !protectedUrls.includes(item.url),
	);

	return (
		<List
			items={collect(visible, result.pageTitle).filter(
				(item) => !result.unavailable.includes(item.url),
			)}
			tabId={tabId}
			resources={result.resources}
			open={open}
			run={run}
		/>
	);
}
