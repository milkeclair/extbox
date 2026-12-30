import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";

// ページへの取り付け、計測、ファイル保存のために必要な要素だけを許可する。
const infrastructure = new Map([
	["ui/layouts/overlay/host.ts", "div"],
	["features/layout-editor/app/layout/grid/port.ts", "div"],
	["features/media-downloader/save/download.ts", "a"],
	["features/media-downloader/detect/scan.ts", "canvas"],
]);

export const components = defineRule({
	query: ast("JS_CALL_EXPRESSION", "JS_NEW_EXPRESSION"),
	run(node, context) {
		const method = node.callee?.text;
		const option = node.kind === "JS_NEW_EXPRESSION" && method === "Option";

		if (
			!option &&
			method !== "document.createElement" &&
			method !== "document.createElementNS"
		) {
			return;
		}

		const file = context.filePath
			.replaceAll("\\", "/")
			.split(/(?:^|\/)src\//)
			.at(-1);

		if (!file || !/^(app|features|ui)\//.test(file)) {
			return;
		}

		const tag = node.arguments?.args[0];
		const allowed = infrastructure.get(file);

		if (
			method === "document.createElement" &&
			allowed &&
			tag &&
			/^['"`][a-z]+['"`]$/.test(tag.text) &&
			tag.text.slice(1, -1) === allowed
		) {
			return;
		}

		registerDiagnostic(
			node,
			"error",
			"画面の操作部品は React コンポーネントとして描画してください。",
		);
	},
});
