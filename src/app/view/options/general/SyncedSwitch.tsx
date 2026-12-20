import type { RunTask } from "@app/view/useSettings";
import { saveSetting } from "@core/settings/sync/save";
import { Switch } from "@ui/forms/Switch";
import { SettingRow } from "@ui/layout/SettingRow";

interface Props {
	name: string;
	label: string;
	checked: boolean;
	run: RunTask;
}

export function SyncedSwitch({ name, label, checked, run }: Props) {
	return (
		<SettingRow label={label}>
			<Switch
				label={label}
				checked={checked}
				onChange={(value) => run(saveSetting({ key: name, isEnabled: value }))}
			/>
		</SettingRow>
	);
}
