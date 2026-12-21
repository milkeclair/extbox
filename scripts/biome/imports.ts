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
	web: ["web"],
	extension: ["web", "extension"],
	ui: ["web", "ui"],
	features: ["features", "web", "extension", "ui"],
	app: ["web", "extension", "ui", "app", "generated"],
};

function dependency(node: JsAstNode, filePath: string) {
	const file = filePath.replaceAll("\\", "/").split("/src/").at(-1);
	const path = node.text.slice(1, -1);

	if (!file) {
		return;
	}

	const [layer, feature] = file.split("/");

	if (!allowed[layer]) {
		return;
	}

	const [target, other] = destination(file, path);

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
		target === "app" &&
		screens.includes(feature) &&
		screens.includes(other) &&
		other !== feature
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
