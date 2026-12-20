import { dispatchPageAction } from "@core/page/dispatch";
import { allowedSites } from "@core/page/sites";
import { Button } from "@ui/actions/Button";
import { Switch } from "@ui/forms/Switch";
import { SettingRow } from "@ui/layout/SettingRow";
import { useEffect, useState } from "react";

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

	await browser.storage.local.set({ "layout-editor:sites": [...updated] });

	if (!isEnabled) {
		await browser.permissions.remove({ origins: [pattern] });
	}
}

function useSite() {
	const [origin, setOrigin] = useState("");
	const [enabled, setEnabled] = useState(false);
	const [sync, setSync] = useState(false);
	const [message, setMessage] = useState("");
	const pattern = origin
		? `${new URL(origin).protocol}//${new URL(origin).hostname}/*`
		: "";

	useEffect(() => {
		async function load() {
			const url = await activeSite();

			if (!url) {
				return;
			}

			setOrigin(url.origin);
			setEnabled(
				(await allowedSites("layout-editor")).includes(
					`${url.protocol}//${url.hostname}/*`,
				),
			);
			const key = `layout-editor:sync:${url.origin}`;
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

		await saveSite(pattern, isEnabled);
		setEnabled(isEnabled);
		setMessage("次回の読み込みから反映します");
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
			[`layout-editor:sync:${origin}`]: isSynced,
		});
		setSync(isSynced);
		setMessage("次に編集するときから保存先を切り替えます");
	}

	function run(task: Promise<unknown>) {
		void task.catch(() =>
			setMessage("操作できません。ページと権限を確認してください"),
		);
	}

	return { origin, enabled, pattern, sync, message, run, auto, changeSync };
}

export default function Popup() {
	const { origin, enabled, pattern, sync, message, run, auto, changeSync } =
		useSite();

	if (!origin) {
		return <p>{message || "Webページで利用できます"}</p>;
	}

	return (
		<>
			<SettingRow label="このサイトで自動復元" detail={pattern}>
				<Switch
					label="このサイトで自動復元"
					checked={enabled}
					onChange={(value) => run(auto(value))}
				/>
			</SettingRow>
			<SettingRow label="同期用の配置を使う">
				<Switch
					label="同期用の配置を使う"
					checked={sync}
					onChange={(value) => run(changeSync(value))}
				/>
			</SettingRow>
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
