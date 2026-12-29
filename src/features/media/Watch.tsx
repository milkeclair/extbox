import type { PanelProps } from "@extension/feature/panel";
import { Button } from "@ui/components/actions/Button";
import { useEffect, useState } from "react";
import { collect } from "./detect/collect";
import type { page } from "./detect/page";
import { type Session, sessionKey } from "./detect/session";
import { start } from "./detect/start";
import { List } from "./List";

export function Watch({
	result,
	run,
}: {
	result: Awaited<ReturnType<typeof page>>;
	run: PanelProps["run"];
}) {
	const { tabId, origin, items } = result;
	const [session, setSession] = useState<Session>();
	const key = sessionKey(tabId);
	const current = session?.origin === origin ? session.items : undefined;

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

	function toggle() {
		run(current ? browser.storage.session.remove(key) : start(tabId, origin));
	}

	return (
		<>
			<List
				items={current ? collect([...current, ...items]) : items}
				tabId={tabId}
				run={run}
			/>
			<Button onClick={toggle}>{current ? "検出を停止" : "通信の検出"}</Button>
		</>
	);
}
