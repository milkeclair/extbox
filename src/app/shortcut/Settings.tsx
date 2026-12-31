import { shortcutSites } from "@adapter/commands/origins";
import { requestKeys } from "@adapter/commands/request";
import { formatShortcut } from "@contracts/format";
import { shortcutFromEvent } from "@contracts/fromEvent";
import { parseShortcut } from "@contracts/validate";
import { featureCommands } from "@extension/commands/commands";
import { saveShortcut } from "@extension/commands/save";
import type { Feature } from "@extension/feature/define";
import type { Preferences } from "@extension/settings/feature/values";
import { Button } from "@ui/components/actions/Button";
import { ShortcutInput } from "@ui/components/forms/Shortcut";
import { useEffect, useState } from "react";
import styles from "./Settings.module.css";

function KeyPermission({ run }: { run: (task: Promise<unknown>) => void }) {
	const [needed, setNeeded] = useState(false);
	useEffect(() => {
		if (!shortcutSites.length) {
			return;
		}

		async function refresh() {
			const granted = await browser.permissions.contains({
				origins: shortcutSites,
			});
			setNeeded(!granted);
		}

		refresh();
		browser.permissions.onAdded.addListener(refresh);
		browser.permissions.onRemoved.addListener(refresh);

		return () => {
			browser.permissions.onAdded.removeListener(refresh);
			browser.permissions.onRemoved.removeListener(refresh);
		};
	}, []);

	return (
		needed && (
			<Button onClick={() => run(requestKeys())}>
				ショートカットのサイト権限を許可
			</Button>
		)
	);
}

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

	if ((!shortcutSites.length && !browser.commands) || !commands.length) {
		return null;
	}

	return (
		<details className={styles.group}>
			<summary>ショートカット</summary>
			{commands.some(
				({ setting }) => parseShortcut(settings[setting])?.length,
			) && <KeyPermission run={run} />}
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
							value={formatShortcut(parseShortcut(value) ?? [], isMac)}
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
