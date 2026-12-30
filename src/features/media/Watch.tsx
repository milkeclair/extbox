import type { PanelProps } from "@extension/feature/panel";
import { SwitchRow } from "@ui/layouts/row/SwitchRow";
import { useEffect, useState } from "react";
import { collect } from "./detect/collect";
import type { page } from "./detect/page";
import { type Session, sessionKey } from "./detect/session";
import { List } from "./List";
import type { RequestSource } from "./stream/inspect";
import { loginOrigin } from "./transfer/login";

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
	open: (source: RequestSource) => void;
	result: Awaited<ReturnType<typeof page>>;
	run: PanelProps["run"];
}) {
	const { tab, items, protectedUrls } = result;
	const { id: tabId, url } = tab;
	const [shouldUseLogin, setLogin] = useState(false);
	const current = useDetected(tabId, url);

	const visible = [...current, ...items].filter(
		(item) => !protectedUrls.includes(item.url),
	);

	const media = collect(visible, result.pageTitle).filter(
		(item) => !result.unavailable.includes(item.url),
	);
	const origin = loginOrigin(tab);
	const local = media.some(
		(item) =>
			(item.kind === "hls" || item.kind === "dash") &&
			new URL(item.url).origin === origin,
	);

	function select(source: RequestSource) {
		const loginTab =
			shouldUseLogin && new URL(source.url).origin === origin
				? tabId
				: undefined;
		open({
			...source,
			loginTab,
			manifest: loginTab === undefined ? source.manifest : undefined,
		});
	}

	return (
		<>
			{local && (
				<SwitchRow
					label="このサイトの配信にログイン状態を使う"
					checked={shouldUseLogin}
					onChange={setLogin}
				/>
			)}
			<List
				items={media}
				tabId={tabId}
				resources={result.resources}
				open={select}
				run={run}
			/>
		</>
	);
}
