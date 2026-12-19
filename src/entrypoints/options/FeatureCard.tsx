import { Fragment } from "react";
import type { Feature } from "../../core/feature/defineFeature";
import {
	releaseUnusedPermissions,
	requiredPermissions,
} from "../../core/permissions";
import { setLocallyDisabled } from "../../core/storage/local";
import { panels } from "../../settingsRegistry";
import { Button, Card, SettingRow, Switch } from "../../ui/components";
import type { SettingsProps } from "../../ui/hooks/useSettings";
import { SyncedSwitch } from "./SyncedSwitch";

async function requestPermissions(feature: Feature) {
	const granted = await browser.permissions.request(
		requiredPermissions(feature),
	);
	if (!granted) throw Error("権限が必要です");
}

interface Props extends SettingsProps {
	feature: Feature;
}

export function FeatureCard({ feature, data, run }: Props) {
	const { id, name, description, permissions = [], matches = [] } = feature;
	const enabled = data.settings[id];
	const granted = data.grants[id];
	const Panel = panels[id] ?? Fragment;

	async function toggle(value: boolean) {
		if (value && !granted) await requestPermissions(feature);
		await browser.storage.sync.set({ [id]: value });
		if (!value) await releaseUnusedPermissions(feature, data.settings);
	}

	return (
		<Card>
			<SettingRow label={name} detail={description}>
				<Switch
					label={name}
					checked={enabled}
					onChange={(value) => run(toggle(value))}
				/>
			</SettingRow>
			{enabled && (
				<>
					{!granted && (
						<SettingRow
							label="権限が必要です"
							detail={[...permissions, ...matches].join(", ")}
						>
							<Button onClick={() => run(requestPermissions(feature))}>
								許可
							</Button>
						</SettingRow>
					)}
					<Panel>
						{Object.entries(feature.settings ?? {}).map(([key, label]) => {
							const settingName = `${id}.${key}`;
							return (
								<SyncedSwitch
									key={settingName}
									name={settingName}
									label={label}
									checked={data.settings[settingName]}
									run={run}
								/>
							);
						})}
					</Panel>
					<SettingRow label="この端末でのみ停止">
						<Switch
							label={`${name}をこの端末でのみ停止`}
							checked={data.disabled.includes(id)}
							onChange={(value) => run(setLocallyDisabled(id, value))}
						/>
					</SettingRow>
				</>
			)}
		</Card>
	);
}
