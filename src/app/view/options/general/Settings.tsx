import type { RunTask } from "@app/view/useSettings";
import { Card } from "@ui/layout/Card";
import { SyncedSwitch } from "./SyncedSwitch";

export function GeneralSettings({
	hasMenus,
	run,
}: {
	hasMenus: boolean;
	run: RunTask;
}) {
	return (
		<>
			<h2>共通設定</h2>
			<Card>
				<SyncedSwitch
					name="menus"
					label="対応するアクションを右クリックメニューに表示"
					checked={hasMenus}
					run={run}
				/>
			</Card>
		</>
	);
}
