import type { Feature } from "@core/feature/define";
import type { Preferences } from "@core/settings/feature/values";
import { featureCommands } from "@core/shortcut/browser/commands";
import { saveShortcut } from "@core/shortcut/browser/save";
import { ShortcutInput } from "@ui/components/ShortcutInput";
import type { RunTask } from "@ui/hooks/useSettings";
import styles from "./CommandSettings.module.css";

interface Props {
	feature: Feature;
	settings: Preferences;
	run: RunTask;
}

export function CommandSettings({ feature, settings, run }: Props) {
	return featureCommands(feature).map(({ setting, command }) => {
		const value = settings[setting];
		const label = `${command.title}のショートカット`;

		return (
			<div className={styles.command} key={setting}>
				<strong>{label}</strong>
				<ShortcutInput
					label={label}
					value={typeof value === "string" ? value : ""}
					onChange={(shortcut) =>
						run(saveShortcut(settings, setting, shortcut))
					}
				/>
			</div>
		);
	});
}
