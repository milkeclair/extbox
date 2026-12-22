import { activeTab } from "@extension/content/active";
import { dispatchPageAction } from "@extension/content/dispatch";
import { saveAccess } from "@extension/site/access";
import { sitePattern } from "@extension/site/pattern";
import { requestSite } from "@extension/site/request";
import { allowedSites } from "@extension/site/sites";
import { Button } from "@ui/components/actions/Button";
import { SwitchRow } from "@ui/layouts/row/SwitchRow";
import { useCallback, useEffect, useState } from "react";
import styles from "./Popup.module.css";
import { layoutKeys } from "./storageKeys";

async function activeSite() {
	const tab = await activeTab();

	if (tab?.id === undefined || !tab.url?.match(/^https?:/)) {
		return;
	}

	const url = new URL(tab.url);

	return {
		tabId: tab.id,
		origin: url.origin,
		pattern: sitePattern(url),
	};
}

function useSite() {
	const [site, setSite] = useState<Awaited<ReturnType<typeof activeSite>>>();
	const [enabled, setEnabled] = useState(false);
	const [message, setMessage] = useState("");

	useEffect(() => {
		async function load() {
			const current = await activeSite();

			if (!current) {
				setMessage("Webページで利用できます");

				return;
			}

			setSite(current);
		}

		void load().catch(() => setMessage("サイトを確認できません"));
	}, []);

	useEffect(() => {
		if (!site) {
			return;
		}

		const { pattern } = site;

		async function refresh() {
			try {
				const sites = await allowedSites(layoutKeys.id);
				setEnabled(sites.includes(pattern));
			} catch {
				setMessage("権限を確認できません");
			}
		}

		browser.storage.local.onChanged.addListener(refresh);
		refresh();

		return () => browser.storage.local.onChanged.removeListener(refresh);
	}, [site]);

	async function toggle(isEnabled: boolean) {
		if (!site) {
			return;
		}

		setMessage("");
		const { pattern, tabId } = site;

		if (isEnabled) {
			await requestSite({
				id: layoutKeys.id,
				pattern,
				tabId,
				action: "remember",
			});
		} else {
			await saveAccess(layoutKeys.id, { pattern, isEnabled });
		}
	}

	const run = useCallback((task: Promise<unknown>) => {
		void task.catch(() => setMessage("ページと権限を確認してください"));
	}, []);

	return { site, enabled, message, toggle, run };
}

export default function Popup() {
	const { site, enabled, message, toggle, run } = useSite();

	if (!site) {
		return <p role="status">{message}</p>;
	}

	return (
		<>
			<div className={styles.actions}>
				<Button onClick={() => run(dispatchPageAction(layoutKeys.id, "next"))}>
					次の配置
				</Button>
				<Button onClick={() => run(dispatchPageAction(layoutKeys.id, "reset"))}>
					初期配置
				</Button>
			</div>
			<SwitchRow
				label="このサイトで自動復元"
				detail={new URL(site.origin).host}
				checked={enabled}
				onChange={(value) => run(toggle(value))}
			/>
			{message && <p role="alert">{message}</p>}
		</>
	);
}
