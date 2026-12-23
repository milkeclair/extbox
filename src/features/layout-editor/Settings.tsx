import type { PanelProps } from "@extension/feature/panel";
import { saveAccess } from "@extension/site/access";
import { allowedSites } from "@extension/site/sites";
import { Button } from "@ui/components/actions/Button";
import { SettingRow } from "@ui/layouts/row/SettingRow";
import { useEffect, useState } from "react";
import { SavedPresets } from "./presets/SavedPresets";
import { layoutKeys } from "./storage/storageKeys";

export default function Settings(props: Pick<PanelProps, "disabledHere">) {
	return (
		<>
			<SavedPresets disabled={Boolean(props.disabledHere)} />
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
