import { createSelect } from "@ui/components/forms/select";
import { createText } from "@ui/components/forms/text";
import type { Surface } from "./components/surface";

const nameLimit = 50;
const pathLimit = 256;

interface Entry {
	name: string;
	pattern: string;
	load: () => void;
	remove: () => void;
}

interface Options {
	ui: Surface;
	submit: (name: string, pattern: string) => void;
}

export function presetPanel({ ui, submit }: Options) {
	const { panel, button } = ui;
	panel.replaceChildren();
	const heading = document.createElement("strong");
	heading.textContent = "このサイトの配置";
	panel.append(heading);

	function show(entries: Entry[]) {
		if (!panel.contains(heading)) {
			return;
		}

		const { name, path } = fields(panel);
		button({
			label: "プリセットを保存",
			action: () => submit(name.value, path.value),
			parent: panel,
		}).className = "wide";

		for (const entry of entries) {
			const row = document.createElement("div");
			row.className = "wide layerRow";
			const load = button({
				label: entry.name,
				action: entry.load,
				parent: row,
			});
			const scope = document.createElement("small");
			scope.textContent = `自動適用: ${entry.pattern}`;
			load.title = scope.textContent;
			load.append(scope);
			button({
				label: "削除",
				action: () => {
					if (confirm("この配置を削除しますか？")) {
						entry.remove();
					}
				},
				parent: row,
			});
			panel.append(row);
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

	return { show, active: () => panel.contains(heading) };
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
