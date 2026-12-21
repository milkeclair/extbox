import { createSelect } from "@ui/dom/select";
import { createText } from "@ui/dom/text";
import type { Layout } from "./features/arrangement/canvas";
import { capturePreset } from "./features/presets/capture";
import { matchingPresets } from "./features/presets/manual/applicable";
import { listPresets, type Preset } from "./features/presets/manual/list";
import { writePresets } from "./features/presets/manual/save";
import { restorePreset } from "./features/presets/restore";
import type { Surface } from "./ui/surface";

const nameLimit = 50;
const pathLimit = 256;

interface PresetsOptions {
	ui: Surface;
	layout: () => Layout;
	apply: (layout: Layout) => void;
	isSynced: boolean;
}

export async function presets({ ui, layout, apply, isSynced }: PresetsOptions) {
	const { panel, button, say } = ui;
	panel.replaceChildren();
	const heading = document.createElement("strong");
	heading.textContent = isSynced
		? "このサイトの配置 · 同期"
		: "このサイトの配置 · 端末内";
	panel.append(heading);
	const all = await listPresets(isSynced);

	if (!panel.contains(heading)) {
		return;
	}

	const { name, path } = fields(panel);

	async function update(next: Preset[]) {
		try {
			await writePresets(next, isSynced);
			say("保存しました。自動復元はポップアップで有効にできます");

			if (panel.contains(heading)) {
				await presets({ ui, layout, apply, isSynced });
			}
		} catch {
			say("保存に失敗しました。同期容量を確認してください");
		}
	}
	button({
		label: "配置を保存",
		action: () => {
			try {
				const preset = capturePreset({
					name: name.value,
					pattern: path.value,
					layout: layout(),
				});

				if (
					all.some((entry) => entry.name === preset.name) &&
					!confirm("同名の配置を上書きしますか？")
				) {
					return;
				}

				void update([
					preset,
					...all.filter((entry) => entry.name !== preset.name),
				]);
			} catch (error) {
				say(String(error));
			}
		},
		parent: panel,
	}).className = "wide";
	showList({ ui, all, apply, update });
}

function fields(panel: HTMLElement) {
	const name = createText("配置名", nameLimit);
	name.className = "wide";
	name.placeholder = "配置名";
	const scope = createSelect("適用範囲");
	scope.className = "wide";
	const path = createText("対象パス", pathLimit);
	path.className = "wide";
	path.value = location.pathname;

	for (const [label, value] of [
		["このパス", location.pathname],
		[
			"同じ階層",
			`${location.pathname.slice(0, location.pathname.lastIndexOf("/") + 1)}*`,
		],
		["サイト全体", "/*"],
		["カスタム", ""],
	]) {
		scope.add(new Option(label, value));
	}

	scope.onchange = () => {
		path.value = scope.value || location.pathname;
		path.readOnly = Boolean(scope.value);
	};
	path.readOnly = true;
	panel.append(name, scope, path);

	return { name, path };
}

interface ShowListOptions {
	ui: Pick<Surface, "panel" | "say" | "button" | "overlay">;
	all: Preset[];
	apply: (layout: Layout) => void;
	update: (next: Preset[]) => Promise<void>;
}

function showList({ ui, all, apply, update }: ShowListOptions) {
	const { panel, say, button } = ui;

	for (const preset of all) {
		const load = button({
			label: preset.name,
			action: () => {
				const result = restorePreset(preset);

				if (!result) {
					return say("一致する領域が見つかりません");
				}

				apply(result);
				say("配置を適用しました");
			},
			parent: panel,
		});
		load.disabled = !matchingPresets([preset]).length;
		load.title = preset.pattern;
		button({
			label: "削除",
			action: () => {
				if (confirm("この配置を削除しますか？")) {
					void update(all.filter((entry) => entry !== preset));
				}
			},
			parent: panel,
		});
	}

	button({
		label: "閉じる",
		action: () => {
			panel.hidden = true;
			ui.overlay.layer.focus();
		},
		parent: panel,
	}).className = "wide";
}
