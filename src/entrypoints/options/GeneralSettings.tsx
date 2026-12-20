import { Card } from "../../ui/components/Card";
import type { SettingsProps } from "./Options";
import { SyncedSwitch } from "./SyncedSwitch";

export function GeneralSettings({ data, run }: SettingsProps) {
	return (
		<>
			<h2>共通設定</h2>
			<Card>
				<SyncedSwitch
					name="menus"
					label="対応するアクションを右クリックメニューに表示"
					checked={data.settings.menus === true}
					run={run}
				/>
			</Card>
		</>
	);
}
