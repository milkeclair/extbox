import { saveSetting } from "../../core/storage/saveSetting";
import { SettingRow } from "../../ui/components/SettingRow";
import { Switch } from "../../ui/components/Switch";
import type { RunTask } from "../../ui/hooks/useSettings";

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
				onChange={(value) => run(saveSetting(name, value))}
			/>
		</SettingRow>
	);
}
