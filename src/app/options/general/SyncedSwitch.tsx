import type { RunTask } from "@app/settings/useSettings";
import { saveSetting } from "@extension/settings/sync/save";
import { SwitchRow } from "@ui/layouts/row/SwitchRow";

export function SyncedSwitch({
	name,
	label,
	checked,
	run,
}: {
	name: string;
	label: string;
	checked: boolean;
	run: RunTask;
}) {
	return (
		<SwitchRow
			label={label}
			checked={checked}
			onChange={(value) => run(saveSetting({ key: name, isEnabled: value }))}
		/>
	);
}
