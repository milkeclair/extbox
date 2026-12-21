import { allowedSites } from "@core/page/sites";
import { Button } from "@ui/actions/Button";
import { type PanelProps, panelSettings } from "@ui/feature/panel";
import { SettingRow } from "@ui/layout/SettingRow";
import { SwitchRow } from "@ui/layout/SwitchRow";
import { useEffect, useState } from "react";
import { layoutKeys } from "./app/features/storageKeys";

import feature from "./feature";

export default function Settings(props: PanelProps) {
	const { settings, update } = panelSettings(feature, props);

	return (
		<>
			<SwitchRow
				label="弾むアニメーション"
				detail="端末で動きを減らしている場合は停止します。"
				checked={settings.motion}
				onChange={(motion) => update({ motion })}
			/>
			<Sites />
		</>
	);
}

function Sites() {
	const [sites, set] = useState<string[]>([]);
	useEffect(() => {
		const refresh = () => {
			void allowedSites("layout-editor").then(set);
		};
		refresh();
		browser.storage.local.onChanged.addListener(refresh);

		return () => browser.storage.local.onChanged.removeListener(refresh);
	}, []);
	async function remove(site: string) {
		await browser.storage.local.set({
			[layoutKeys.sites]: sites.filter((pattern) => pattern !== site),
		});
		await browser.permissions.remove({ origins: [site] });
	}

	return (
		<>
			{sites.map((site) => (
				<SettingRow key={site} label={site}>
					<Button onClick={() => remove(site)}>自動復元を解除</Button>
				</SettingRow>
			))}
		</>
	);
}
