import type { RunTask } from "@app/settings/useSettings";
import { Card } from "@ui/layouts/card/Card";
import { SyncedSwitch } from "./SyncedSwitch";

export function GeneralSettings({
	hasMenus,
	run,
}: {
	hasMenus: boolean;
	run: RunTask;
}) {
	if (!browser.menus) {
		return null;
	}

	return (
		<>
			<h2>共通設定</h2>
			<Card>
				<SyncedSwitch
					name="menus"
					label="右クリックメニューに表示"
					checked={hasMenus}
					run={run}
				/>
			</Card>
		</>
	);
}
