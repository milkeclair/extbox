import { Switch } from "@ui/forms/Switch";
import { SettingRow } from "@ui/layout/SettingRow";
import { useFeatureSettings } from "@ui/feature/useSettings";
import feature from "./feature";
import styles from "./Settings.module.css";

export default function Settings() {
	const { settings, update } = useFeatureSettings(feature);

	return (
		<div className={styles.settings}>
			<SettingRow label="サンプル設定">
				<Switch label="サンプル設定" checked={settings.example} onChange={(example) => update({ example })} />
			</SettingRow>
		</div>
	);
}
