import { useFeatureSettings } from "@ui/feature/useSettings";
import { SwitchRow } from "@ui/layout/SwitchRow";
import feature from "./feature";
import { Sites } from "./Sites";

export default function Settings() {
	const { settings, update } = useFeatureSettings(feature);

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
