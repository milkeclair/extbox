import { Fragment, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Feature } from "../core/feature/defineFeature";
import { execute } from "../core/feature/lifecycle";
import { matchesSite } from "../core/feature/matches";
import { release, required } from "../core/permissions";
import { backup, restore } from "../core/storage/backup";
import { setDisabled } from "../core/storage/local";
import { features } from "../registry";
import { panels } from "../settingsRegistry";
import {
	Button,
	Card,
	SearchInput,
	Select,
	SettingRow,
	Switch,
} from "../ui/components";
import { useSettings } from "../ui/hooks/useSettings";
import "../ui/styles/reset.css";
import "../ui/styles/tokens.css";
import "../ui/styles/theme.css";
import s from "./app.module.css";

const popup = location.pathname === "/popup.html";
async function invoke(f: Feature) {
	const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
	await execute(f, tab?.url);
}
async function grant(f: Feature) {
	if (!(await browser.permissions.request(required(f))))
		throw Error("権限が必要です");
}
function App() {
	const [query, setQuery] = useState("");
	const { data, run, message } = useSettings();
	if (!data) return <p>{message || "読み込み中…"}</p>;
	const { settings, disabled, grants, theme } = data;
	async function toggle(f: Feature, value: boolean) {
		if (value && !grants[f.id]) await grant(f);
		await browser.storage.sync.set({ [f.id]: value });
		if (!value) await release(f, settings);
	}
	const visible = features.filter((f) =>
		[f.name, f.category, f.description, f.id, ...(f.keywords ?? [])]
			.join(" ")
			.toLowerCase()
			.includes(query.trim().toLowerCase()),
	);
	const actions = features.filter(
		(f) =>
			settings[f.id] &&
			!disabled.includes(f.id) &&
			grants[f.id] &&
			f.action &&
			f.action.popup !== false &&
			matchesSite(f.matches, data.url),
	);
	function setting(key: string, label: string) {
		return (
			<SettingRow key={key} label={label}>
				<Switch
					label={label}
					checked={settings[key]}
					onChange={(v) => run(browser.storage.sync.set({ [key]: v }))}
				/>
			</SettingRow>
		);
	}
	return (
		<main className={popup ? s.popup : s.page}>
			<header className={s.header}>
				<img src="icon.png" alt="" width={popup ? 32 : 48} />
				<h1>Extbox</h1>
				{popup && (
					<Button onClick={() => run(browser.runtime.openOptionsPage())}>
						設定
					</Button>
				)}
			</header>
			<div role="status" className={s.status}>
				{message}
			</div>
			{popup ? (
				<>
					<h2>アクション</h2>
					{actions.map((f) => (
						<Button key={f.id} onClick={() => run(invoke(f), "実行しました")}>
							{f.action?.title}
						</Button>
					))}
					{!actions.length && <p>設定から使いたい機能を有効にしてください。</p>}
				</>
			) : (
				<>
					<div className={s.heading}>
						<h2>機能</h2>
						<p>
							{
								features.filter(
									(f) =>
										settings[f.id] && grants[f.id] && !disabled.includes(f.id),
								).length
							}{" "}
							/ {features.length} 有効
						</p>
					</div>
					<SearchInput
						value={query}
						onChange={(e) => setQuery(e.target.value)}
					/>
					{!visible.length && <p>一致する機能はありません。</p>}
					{visible.map((f) => {
						const Panel = panels[f.id] ?? Fragment;
						return (
							<Card key={f.id}>
								<SettingRow label={f.name} detail={f.description}>
									<Switch
										label={f.name}
										checked={settings[f.id]}
										onChange={(v) => run(toggle(f, v))}
									/>
								</SettingRow>
								{settings[f.id] && (
									<>
										{!grants[f.id] && (
											<SettingRow
												label="権限が必要です"
												detail={[
													...(f.permissions ?? []),
													...(f.matches ?? []),
												].join(", ")}
											>
												<Button onClick={() => run(grant(f))}>許可</Button>
											</SettingRow>
										)}
										<Panel>
											{Object.entries(f.settings ?? {}).map(([key, label]) =>
												setting(`${f.id}.${key}`, label),
											)}
										</Panel>
										<SettingRow label="この端末でのみ停止">
											<Switch
												label={`${f.name}をこの端末でのみ停止`}
												checked={disabled.includes(f.id)}
												onChange={(v) => run(setDisabled(f.id, v))}
											/>
										</SettingRow>
									</>
								)}
							</Card>
						);
					})}
					<h2>共通設定</h2>
					<Card>
						<SettingRow label="テーマ">
							<Select
								aria-label="テーマ"
								value={theme}
								onChange={(e) =>
									run(browser.storage.sync.set({ theme: e.target.value }))
								}
							>
								<option value="system">システム</option>
								<option value="light">ライト</option>
								<option value="dark">ダーク</option>
							</Select>
						</SettingRow>
						{setting("menus", "右クリックメニューに表示")}
					</Card>
					<h2>同期とバックアップ</h2>
					<p>
						Firefox Sync
						で拡張機能の同期を有効にすると、設定が端末間で共有されます。端末別の停止設定と権限は同期・バックアップの対象外です。
					</p>
					<div className={s.tools}>
						<Button onClick={() => run(backup())}>エクスポート</Button>
						<label className={s.file}>
							インポート
							<input
								type="file"
								accept=".json"
								onChange={(e) => {
									const file = e.target.files?.[0];
									if (file) run(restore(file));
									e.target.value = "";
								}}
							/>
						</label>
					</div>
				</>
			)}
		</main>
	);
}
const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
