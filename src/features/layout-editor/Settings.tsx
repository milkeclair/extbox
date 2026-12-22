import { type PanelProps, panelSettings } from "@extension/feature/panel";
import { saveAccess } from "@extension/site/access";
import { allowedSites } from "@extension/site/sites";
import { Button } from "@ui/components/actions/Button";
import { SettingRow } from "@ui/layouts/row/SettingRow";
import { SwitchRow } from "@ui/layouts/row/SwitchRow";
import { useEffect, useState } from "react";
import feature from "./feature";
import { TabPresets } from "./presets/TabPresets";
import { layoutKeys } from "./storageKeys";

export default function Settings(props: PanelProps) {
	const { settings, update } = panelSettings(feature, props);

	return (
		<>
			<TabPresets disabled={Boolean(props.disabledHere)} />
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
		await saveAccess(layoutKeys.id, { pattern: site, isEnabled: false });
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
