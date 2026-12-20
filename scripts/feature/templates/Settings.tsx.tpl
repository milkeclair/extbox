import { SwitchRow } from "@ui/layout/SwitchRow";
import { useFeatureSettings } from "@ui/feature/useSettings";
import feature from "./feature";
import styles from "./Settings.module.css";

export default function Settings() {
	const { settings, update } = useFeatureSettings(feature);

	return (
		<div className={styles.settings}>
			<SwitchRow label="サンプル設定" checked={settings.example} onChange={(example) => update({ example })} />
		</div>
	);
}
