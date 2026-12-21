import { dispatchPageAction } from "@core/page/dispatch";
import { allowedSites } from "@core/page/sites";
import { Button } from "@ui/actions/Button";
import { SwitchRow } from "@ui/layout/SwitchRow";
import { useEffect, useState } from "react";
import { layoutKeys } from "./app/features/storageKeys";

async function activeSite() {
	const [tab] = await browser.tabs.query({
		active: true,
		currentWindow: true,
	});

	if (!tab.url?.match(/^https?:/)) {
		return;
	}

	return new URL(tab.url);
}

async function saveSite(pattern: string, isEnabled: boolean) {
	const sites = await allowedSites("layout-editor");
	const updated = new Set(sites);

	if (isEnabled) {
		updated.add(pattern);
	} else {
		updated.delete(pattern);
	}

	await browser.storage.local.set({ [layoutKeys.sites]: [...updated] });

	if (isEnabled) {
		await dispatchPageAction(layoutKeys.id, "remember");

		return "「完了」した配置をこの端末で自動保存します";
	}

	await browser.permissions.remove({ origins: [pattern] });

	return "自動復元を解除しました";
}

function sitePattern(origin: string) {
	const url = new URL(origin);

	return `${url.protocol}//${url.hostname}/*`;
}

function useSite() {
	const [origin, setOrigin] = useState("");
	const [enabled, setEnabled] = useState(false);
	const [sync, setSync] = useState(false);
	const [message, setMessage] = useState("");
	const pattern = origin ? sitePattern(origin) : "";

	useEffect(() => {
		async function load() {
			const url = await activeSite();

			if (!url) {
				return;
			}

			setOrigin(url.origin);
			setEnabled(
				(await allowedSites("layout-editor")).includes(sitePattern(url.origin)),
			);
			const key = layoutKeys.sync(url.origin);
			setSync((await browser.storage.local.get(key))[key] === true);
		}
		void load().catch(() => setMessage("サイトを確認できません"));
	}, []);

	async function auto(isEnabled: boolean) {
		if (
			isEnabled &&
			!(await browser.permissions.request({ origins: [pattern] }))
		) {
			return;
		}

		setMessage(await saveSite(pattern, isEnabled));
		setEnabled(isEnabled);
	}

	async function changeSync(isSynced: boolean) {
		if (
			isSynced &&
			!confirm(
				"サイト名、対象パス、要素の識別情報と配置をFirefox Syncに保存します。この端末の設定で同期用の一覧に切り替えますか？",
			)
		) {
			return;
		}

		await browser.storage.local.set({
			[layoutKeys.sync(origin)]: isSynced,
		});
		setSync(isSynced);
		setMessage("次に編集するときから保存先を切り替えます");
	}

	function run(task: Promise<unknown>) {
		void task.catch(() =>
			setMessage("操作できません。ページと権限を確認してください"),
		);
	}

	return {
		site: { origin, enabled, pattern, sync },
		message,
		run,
		auto,
		changeSync,
	};
}

export default function Popup() {
	const {
		site: { origin, enabled, pattern, sync },
		message,
		run,
		auto,
		changeSync,
	} = useSite();

	if (!origin) {
		return <p>{message || "Webページで利用できます"}</p>;
	}

	return (
		<>
			<SwitchRow
				label="このサイトで自動復元"
				detail={pattern}
				checked={enabled}
				onChange={(value) => run(auto(value))}
			/>
			<SwitchRow
				label="同期用の配置を使う"
				checked={sync}
				onChange={(value) => run(changeSync(value))}
			/>
			<Button onClick={() => run(dispatchPageAction("layout-editor", "next"))}>
				次の配置
			</Button>
			<Button onClick={() => run(dispatchPageAction("layout-editor", "reset"))}>
				初期配置
			</Button>
			{message && <p role="status">{message}</p>}
		</>
	);
}
