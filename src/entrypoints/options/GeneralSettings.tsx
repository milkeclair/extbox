import { saveTheme } from "../../core/storage/saveTheme";
import { Card } from "../../ui/components/Card";
import { Select } from "../../ui/components/Select";
import { SettingRow } from "../../ui/components/SettingRow";
import type { SettingsProps } from "../../ui/settings/SettingsProps";
import { SyncedSwitch } from "./SyncedSwitch";

export function GeneralSettings({ data, run }: SettingsProps) {
	return (
		<>
			<h2>共通設定</h2>
			<Card>
				<SettingRow label="テーマ">
					<Select
						aria-label="テーマ"
						value={data.theme}
						onChange={(event) => run(saveTheme(event.target.value))}
					>
						<option value="system">システム</option>
						<option value="light">ライト</option>
						<option value="dark">ダーク</option>
					</Select>
				</SettingRow>

				<SyncedSwitch
					name="menus"
					label="右クリックメニューに表示"
					checked={data.settings.menus}
					run={run}
				/>
			</Card>
		</>
	);
}
