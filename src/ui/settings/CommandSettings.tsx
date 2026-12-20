import { featureCommands } from "@core/commands/featureCommands";
import type { Feature } from "@core/feature/defineFeature";
import type { Preferences } from "@core/settings/feature/values";
import { ShortcutInput } from "@ui/components/ShortcutInput";
import type { RunTask } from "@ui/hooks/useSettings";
import styles from "./CommandSettings.module.css";

interface Props {
	feature: Feature;
	settings: Preferences;
	run: RunTask;
}

export function CommandSettings({ feature, settings, run }: Props) {
	async function save(key: string, value: string) {
		if (
			value &&
			Object.entries(settings).some(
				([other, shortcut]) =>
					other.startsWith("@shortcut:") && other !== key && shortcut === value,
			)
		)
			throw Error("このキーは別のアクションに割り当て済みです");

		await browser.storage.sync.set({ [key]: value });
	}

	return featureCommands(feature).map(({ setting, command }) => {
		const value = settings[setting];
		const label = `${command.title}のショートカット`;

		return (
			<div className={styles.command} key={setting}>
				<strong>{label}</strong>
				<ShortcutInput
					label={label}
					value={typeof value === "string" ? value : ""}
					onChange={(shortcut) => run(save(setting, shortcut))}
				/>
			</div>
		);
	});
}
