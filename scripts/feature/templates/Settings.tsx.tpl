import { SwitchRow } from "@ui/layouts/row/SwitchRow";
import { type PanelProps, panelSettings } from "@extension/feature/panel";
import feature from "./feature";
import styles from "./Settings.module.css";

export default function Settings(props: PanelProps) {
	const { settings, update } = panelSettings(feature, props);

	return (
		<div className={styles.settings}>
			<SwitchRow label="サンプル設定" checked={settings.example} onChange={(example) => update({ example })} />
		</div>
	);
}
