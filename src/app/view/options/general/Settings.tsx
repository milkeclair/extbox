import type { SettingsProps } from "@app/view/useSettings";
import { Card } from "@ui/layout/Card";
import { SyncedSwitch } from "./SyncedSwitch";

export function GeneralSettings({ snapshot, run }: SettingsProps) {
	return (
		<>
			<h2>共通設定</h2>
			<Card>
				<SyncedSwitch
					name="menus"
					label="対応するアクションを右クリックメニューに表示"
					checked={snapshot.settings.menus === true}
					run={run}
				/>
			</Card>
		</>
	);
}
