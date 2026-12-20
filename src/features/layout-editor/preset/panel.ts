import type { Surface } from "../editor/surface";
import type { Layout } from "../layout/canvas";
import { type Preset, store } from "./store";

export async function presets(
	ui: Surface,
	layout: () => Layout,
	apply: (layout: Layout) => void,
	sync: boolean,
) {
	const { panel, button, say } = ui;
	panel.replaceChildren();
	const heading = document.createElement("strong");
	heading.textContent = sync
		? "このサイトの配置 · 同期"
		: "このサイトの配置 · 端末内";
	panel.append(heading);
	const all = await store.list(sync);
	if (!panel.contains(heading)) {
		return;
	}
	const { name, path } = fields(panel);

	async function update(next: Preset[]) {
		try {
			await store.write(next, sync);
			say("保存しました。自動復元はポップアップで有効にできます");
			if (panel.contains(heading)) {
				await presets(ui, layout, apply, sync);
			}
		} catch {
			say("保存に失敗しました。同期容量を確認してください");
		}
	}
	button(
		"配置を保存",
		() => {
			try {
				const preset = store.capture(name.value, path.value, layout());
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
		panel,
	).className = "wide";
	showList(ui, all, apply, update);
}

function fields(panel: HTMLElement) {
	const name = document.createElement("input");
	name.className = "wide";
	name.placeholder = "配置名";
	name.maxLength = 50;
	name.ariaLabel = "配置名";
	const scope = document.createElement("select");
	scope.ariaLabel = "適用範囲";
	scope.className = "wide";
	const path = document.createElement("input");
	path.ariaLabel = "対象パス";
	path.className = "wide";
	path.maxLength = 256;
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

function showList(
	ui: Surface,
	all: Preset[],
	apply: (layout: Layout) => void,
	update: (next: Preset[]) => Promise<void>,
) {
	const { panel, say, button } = ui;
	for (const preset of all) {
		const load = button(
			preset.name,
			() => {
				const result = store.restore(preset);
				if (!result) {
					return say("一致する領域が見つかりません");
				}
				apply(result);
				say("配置を適用しました");
			},
			panel,
		);
		load.disabled = !store.applicable([preset]).length;
		load.title = preset.pattern;
		button(
			"削除",
			() => {
				if (confirm("この配置を削除しますか？")) {
					void update(all.filter((entry) => entry !== preset));
				}
			},
			panel,
		);
	}
	button(
		"閉じる",
		() => {
			panel.hidden = true;
			ui.layer.focus();
		},
		panel,
	).className = "wide";
}
