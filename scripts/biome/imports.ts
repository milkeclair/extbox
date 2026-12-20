import {
	ast,
	defineRule,
	type JsAstNode,
	registerDiagnostic,
} from "@biomejs/runtime/plugin";

function destination(file: string, path: string) {
	const parts = file.split("/").slice(0, -1);

	if (path.startsWith("@")) {
		return path.slice(1).split("/");
	}

	if (!path.startsWith(".")) {
		return [];
	}

	for (const part of path.split("/")) {
		if (part === "..") {
			parts.pop();
		} else if (part !== ".") {
			parts.push(part);
		}
	}

	return parts;
}

const allowed: Record<string, string[]> = {
	core: ["core"],
	ui: ["core", "ui"],
	features: ["features", "core", "ui"],
	app: ["core", "ui", "app", "generated"],
};

function dependency(node: JsAstNode, filePath: string) {
	const file = filePath.replaceAll("\\", "/").split("/src/").at(-1);
	const path = node.text.slice(1, -1);

	if (
		!file ||
		path === "@ui/styles/tokens.css" ||
		path === "@ui/styles/reset.css"
	) {
		return;
	}

	const [layer, feature, view] = file.split("/");

	if (!allowed[layer]) {
		return;
	}

	const [target, other, page] = destination(file, path);

	if (!allowed[target] && target !== "generated") {
		return;
	}

	const crossFeature =
		layer === "features" && target === "features" && feature !== other;

	if (crossFeature || !allowed[layer]?.includes(target)) {
		registerDiagnostic(
			node,
			"error",
			"モジュールの依存方向を確認してください。",
		);
	}

	const screens = ["popup", "options"];

	if (
		layer === "app" &&
		feature === "view" &&
		target === "app" &&
		other === "view" &&
		screens.includes(view) &&
		screens.includes(page) &&
		page !== view
	) {
		registerDiagnostic(
			node,
			"error",
			"ポップアップと設定画面は互いに参照できません。",
		);
	}
}

export const imports = defineRule({
	query: ast("JS_MODULE_SOURCE", "JS_IMPORT_CALL_EXPRESSION", "TS_IMPORT_TYPE"),
	run(node, context) {
		if (node.kind === "JS_MODULE_SOURCE") {
			dependency(node, context.filePath);
		} else if (node.kind === "TS_IMPORT_TYPE") {
			const argument = node.arguments?.argument;

			if (argument) {
				dependency(argument, context.filePath);
			}
		} else {
			const target = node.arguments?.args[0];

			if (target?.kind === "JS_STRING_LITERAL_EXPRESSION") {
				dependency(target, context.filePath);
			}
		}
	},
});
