import type { Feature } from "@extension/feature/define";
import type { Preferences } from "@extension/settings/feature/values";
import { featureCommands } from "@extension/shortcut/browser/commands";
import { saveShortcut } from "@extension/shortcut/browser/save";

import { formatShortcut } from "@extension/shortcut/format";
import { shortcutFromEvent } from "@extension/shortcut/fromEvent";
import { ShortcutInput } from "@ui/components/forms/Shortcut";
import styles from "./Settings.module.css";

interface Props {
	feature: Feature;
	settings: Preferences;
	run: (task: Promise<unknown>) => void;
}

export function CommandSettings({ feature, settings, run }: Props) {
	const isMac = navigator.platform.startsWith("Mac");

	return featureCommands(feature).map(({ setting, command }) => {
		const value = settings[setting];
		const label = `${command.title}のショートカット`;

		return (
			<div className={styles.command} key={setting}>
				<strong>{label}</strong>
				<ShortcutInput
					label={label}
					value={typeof value === "string" ? formatShortcut(value, isMac) : ""}
					parse={(event) => shortcutFromEvent({ event, isMac })}
					onChange={(shortcut) =>
						run(saveShortcut({ settings, key: setting, value: shortcut }))
					}
				/>
			</div>
		);
	});
}
