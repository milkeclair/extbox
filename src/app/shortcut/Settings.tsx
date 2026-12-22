import type { Feature } from "@extension/feature/define";
import type { Preferences } from "@extension/settings/feature/values";
import { featureCommands } from "@extension/shortcut/browser/commands";
import { saveShortcut } from "@extension/shortcut/browser/save";

import { formatShortcut } from "@extension/shortcut/format";
import { shortcutFromEvent } from "@extension/shortcut/fromEvent";
import { ShortcutInput } from "@ui/components/forms/Shortcut";
import styles from "./Settings.module.css";

export function CommandSettings({
	feature,
	settings,
	run,
}: {
	feature: Feature;
	settings: Preferences;
	run: (task: Promise<unknown>) => void;
}) {
	const isMac = navigator.platform.startsWith("Mac");

	const commands = featureCommands(feature);

	if (!browser.commands || !commands.length) {
		return null;
	}

	return (
		<details className={styles.group}>
			<summary>ショートカット</summary>
			{commands.map(({ setting, command }) => {
				const value = settings[setting] ?? command.shortcut;
				const label = `${command.title}のショートカット`;

				return (
					<div className={styles.command} key={setting}>
						<span>
							{command.title}
							{command.shortcut && (
								<small>既定 {formatShortcut(command.shortcut, isMac)}</small>
							)}
						</span>
						<ShortcutInput
							label={label}
							value={
								typeof value === "string" ? formatShortcut(value, isMac) : ""
							}
							parse={(event) => shortcutFromEvent({ event, isMac })}
							onChange={(shortcut) =>
								run(saveShortcut({ settings, key: setting, value: shortcut }))
							}
						/>
					</div>
				);
			})}
		</details>
	);
}
