import { createIcon } from "@ui/dom/icon";

const paths = new Map([
	["戻す", "M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2"],
	["やり直す", "m15 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6v2"],
	["列ごと", "M4 3h16v18H4zM10 3v18m4-18v18"],
	["行ごと", "M3 4h18v16H3zM3 10h18M3 14h18"],
	[
		"自由配置",
		"M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3",
	],
	["まとめる", "M3 3h12v6H9v6H3zM9 9h12v12H9z"],
	["解除", "M3 3h7v7H3zM14 14h7v7h-7zM15 3h6v6m0-6-6 6M9 21H3v-6m0 6 6-6"],
	["調整", "M3 7h4m4 0h10M3 17h10m4 0h4M7 4h4v6H7zM13 14h4v6h-4z"],
	["プリセット", "M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5z"],
	["初期配置", "M3 4v6h6M3 10a9 9 0 1 1 2 8"],
	["キャンセル", "M6 6l12 12M6 18 18 6"],
	["完了", "m4 12 5 5L20 6"],
]);

export function toolIcon(button: HTMLButtonElement, label: string) {
	const commands = paths.get(label);

	if (!commands) {
		return;
	}

	button.title = label;
	button.ariaLabel = label;
	button.replaceChildren(createIcon(commands));
}
