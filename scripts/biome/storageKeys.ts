import {
	ast,
	defineRule,
	type JsAstNode,
	type JsObjectExpression,
	registerDiagnostic,
} from "@biomejs/runtime/plugin";

function literal(key: JsAstNode) {
	return (
		key.kind === "JS_STRING_LITERAL_EXPRESSION" ||
		key.kind === "JS_TEMPLATE_EXPRESSION"
	);
}

function report(key: JsAstNode) {
	registerDiagnostic(
		key,
		"error",
		"保存キーは定数または生成関数で共有してください。",
	);
}

function checkMembers(keys: JsObjectExpression) {
	for (const member of keys.members) {
		if (member.kind === "JS_SHORTHAND_PROPERTY_OBJECT_MEMBER") {
			report(member);
		} else if (member.kind === "JS_PROPERTY_OBJECT_MEMBER" && member.name) {
			const name = member.name;

			if (
				name.kind !== "JS_COMPUTED_MEMBER_NAME" ||
				(name.expression && literal(name.expression))
			) {
				report(name);
			}
		}
	}
}

export const storageKeys = defineRule({
	query: ast("JS_CALL_EXPRESSION"),
	run(node) {
		const target = node.callee?.text ?? "";
		const keys = node.arguments?.args[0];

		if (
			!keys ||
			!/^(browser|chrome)\.storage\.(local|sync|session|managed)\.(get|set|remove)$/.test(
				target,
			)
		) {
			return;
		}

		if (literal(keys)) {
			report(keys);
		} else if (keys.kind === "JS_ARRAY_EXPRESSION") {
			keys.elements.filter(literal).forEach(report);
		} else if (keys.kind === "JS_OBJECT_EXPRESSION") {
			checkMembers(keys);
		}
	},
});
