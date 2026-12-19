import type { RunTask } from "./RunTask";
import type { SettingsSnapshot } from "./SettingsSnapshot";

export interface SettingsProps {
	data: SettingsSnapshot;
	run: RunTask;
}
