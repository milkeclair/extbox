import type { PanelProps } from "@extension/feature/panel";
import { useEffect, useMemo, useState } from "react";
import { collect } from "./detect/collect";
import type { page } from "./detect/page";
import { type Session, sessionKey } from "./detect/session";
import { List } from "./List";
import type { RequestSource } from "./stream/inspect";
import type { Selection } from "./transfer/listen";
import { canUseLogin } from "./transfer/login";

const emptySession: Session = { page: "", items: [] };

function useDetected(tabId: number, url: string) {
	const [session, setSession] = useState<Session>();
	const key = sessionKey(tabId);

	useEffect(() => {
		const storage = browser.storage.session;

		function changed(changes: Record<string, browser.storage.StorageChange>) {
			if (key in changes) {
				setSession(changes[key].newValue ?? emptySession);
			}
		}

		storage.onChanged.addListener(changed);
		void storage
			.get(key)
			.then((values) => setSession(values[key] ?? emptySession));

		return () => storage.onChanged.removeListener(changed);
	}, [key]);

	return session?.page === url ? session.items : session && emptySession.items;
}

function useLists(current: Session["items"] | undefined) {
	return useMemo(
		() =>
			new Map(
				current?.flatMap((item) =>
					item.manifest ? [[item.url, item.manifest] as const] : [],
				),
			),
		[current],
	);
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

	const lists = useLists(current);

	if (!current) {
		return null;
	}

	const visible = [...current, ...items].filter(
		(item) => !protectedUrls.includes(item.url),
	);

	const media = collect(visible, result.pageTitle).filter(
		(item) => !result.unavailable.includes(item.url),
	);

	const select = (source: RequestSource) => {
		const page = { lists, context: { tabId, url } };

		open({
			tabId,
			source: canUseLogin(tab, source.url)
				? {
						page,
						url: source.url,
						filename: source.filename,
						loginTab: tabId,
					}
				: { ...source, page },
		});
	};

	return (
		<List
			items={media}
			tabId={tabId}
			resources={{ urls: result.resources, lists }}
			open={select}
			run={run}
		/>
	);
}
