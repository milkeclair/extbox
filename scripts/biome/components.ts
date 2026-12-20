import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";

export const components = defineRule({
	query: ast("JS_CALL_EXPRESSION"),
	run(node, context) {
		if (
			!/(^|\/)src\/(app|features)\//.test(
				context.filePath.replaceAll("\\", "/"),
			)
		) {
			return;
		}

		const method = node.callee?.text;
		const tag =
			node.arguments?.args[method === "document.createElementNS" ? 1 : 0];

		if (
			method !== "document.createElement" &&
			method !== "document.createElementNS"
		) {
			return;
		}

		if (tag && /^['"`](button|input|select|svg)['"`]$/i.test(tag.text)) {
			registerDiagnostic(
				tag,
				"error",
				"DOM の操作部品は ui で定義してください。",
			);
		}
	},
});
