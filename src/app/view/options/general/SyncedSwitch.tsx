import type { RunTask } from "@app/view/useSettings";
import { saveSetting } from "@core/settings/sync/save";
import { SwitchRow } from "@ui/layout/SwitchRow";

interface Props {
	name: string;
	label: string;
	checked: boolean;
	run: RunTask;
}

export function SyncedSwitch({ name, label, checked, run }: Props) {
	return (
		<SwitchRow
			label={label}
			checked={checked}
			onChange={(value) => run(saveSetting({ key: name, isEnabled: value }))}
		/>
	);
}
