import { useFeatureSettings } from "@ui/feature/useSettings";
import { Switch } from "@ui/forms/Switch";
import { SettingRow } from "@ui/layout/SettingRow";
import feature from "./feature";
import { Sites } from "./Sites";

export default function Settings() {
	const { settings, update } = useFeatureSettings(feature);

	return (
		<>
			<SettingRow
				label="弾むアニメーション"
				detail="端末で動きを減らしている場合は停止します。"
			>
				<Switch
					label="弾むアニメーション"
					checked={settings.motion}
					onChange={(motion) => update({ motion })}
				/>
			</SettingRow>
			<Sites />
		</>
	);
}
