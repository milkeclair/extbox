import {
	type AnyJsExportClause,
	type AnyJsModuleItem,
	ast,
	defineRule,
	type JsAstNode,
	type JsModule,
	registerDiagnostic,
} from "@biomejs/runtime/plugin";

function report(node: JsAstNode, message: string) {
	registerDiagnostic(node, "error", message);
}

const vague = /^(data|state|obj|tmp|temp|foo|bar|baz|val|res|arr|str)$/;
const word = /[A-Z]+(?=[A-Z][a-z]|[^A-Za-z]|$)|[A-Z]?[a-z]+/g;

function checkName(node: JsAstNode) {
	const name = node.text;
	const member = node.kind === "JS_LITERAL_MEMBER_NAME";
	// 外部の契約で決まるキーと、別名を付けずに取り込んだ名前は宣言元に従う。
	if (
		node.parent?.kind === "JS_SHORTHAND_NAMED_IMPORT_SPECIFIER" ||
		(member &&
			/^(["']|WEB_EXT_API_KEY$|WEB_EXT_API_SECRET$|getBoundingClientRect$)/.test(
				name,
			))
	) {
		return;
	}
	if ((name.match(word)?.length ?? 0) > 3) {
		report(node, "識別子は3単語以内にしてください。");
	}
	if (member || node.kind === "TS_IDENTIFIER_BINDING") {
		return;
	}
	if ((name.length === 1 && !["x", "y"].includes(name)) || vague.test(name)) {
		report(node, "役割を表す具体的な名前を付けてください。");
	}
}

function valueCount(clause: AnyJsExportClause | undefined) {
	if (
		!clause ||
		("typeToken" in clause && clause.typeToken) ||
		/^TS_(TYPE_ALIAS|INTERFACE|DECLARE)/.test(clause.kind)
	) {
		return 0;
	}
	if ("specifiers" in clause) {
		return clause.specifiers.filter((entry) => !entry.typeToken).length;
	}
	if (clause.kind === "JS_EXPORT_FROM_CLAUSE" && !clause.exportAs) {
		report(clause, "公開する値を1つ明示してください。");

		return 0;
	}
	if (clause.kind !== "JS_VARIABLE_DECLARATION_CLAUSE") {
		return 1;
	}
	const entries = clause.declaration?.declarators;
	if (entries?.some((entry) => entry.id?.kind !== "JS_IDENTIFIER_BINDING")) {
		report(clause, "公開する値を1つ明示してください。");

		return 0;
	}

	return entries?.length ?? 1;
}

function isFunction(statement: AnyJsModuleItem) {
	const clause =
		statement.kind === "JS_EXPORT" ? statement.exportClause : statement;
	if (clause?.kind === "JS_EXPORT_DEFAULT_DECLARATION_CLAUSE") {
		return (
			clause.declaration?.kind === "JS_FUNCTION_EXPORT_DEFAULT_DECLARATION"
		);
	}
	if (
		clause?.kind === "JS_VARIABLE_STATEMENT" ||
		clause?.kind === "JS_VARIABLE_DECLARATION_CLAUSE"
	) {
		return clause.declaration?.declarators.some((entry) =>
			/^JS_(ARROW_)?FUNCTION_EXPRESSION$/.test(
				entry.initializer?.expression?.kind ?? "",
			),
		);
	}

	return clause?.kind === "JS_FUNCTION_DECLARATION";
}

function spacing(statements: readonly AnyJsModuleItem[]) {
	statements.forEach((current, index) => {
		const previous = statements[index - 1];
		if (!previous) {
			return;
		}
		const isReturn = current.kind === "JS_RETURN_STATEMENT";
		if (!isReturn && !(isFunction(previous) && isFunction(current))) {
			return;
		}
		const prefix = current
			.leadingTrivia()
			.map((piece) => piece.text)
			.join("");
		if (!/\n[ \t\r]*\n/.test(prefix)) {
			const label = isReturn ? "return の前" : "関数の間";
			report(current, `${label}に空行を入れてください。`);
		}
	});
}

function checkModule(node: JsModule) {
	spacing(node.items);
	const exports = node.items.filter((item) => item.kind === "JS_EXPORT");
	const count = exports.reduce(
		(sum, item) => sum + valueCount(item.exportClause),
		0,
	);
	if (count > 1) {
		report(exports[exports.length - 1], "値の export は1ファイル1つまでです。");
	}
}

export const structure = defineRule({
	query: ast(
		"JS_MODULE",
		"JS_FUNCTION_BODY",
		"JS_BLOCK_STATEMENT",
		"JS_IDENTIFIER_BINDING",
		"TS_IDENTIFIER_BINDING",
		"JS_LITERAL_MEMBER_NAME",
		"JS_PARAMETERS",
		"TS_AS_EXPRESSION",
		"TS_TYPE_ASSERTION_EXPRESSION",
		"JS_VARIABLE_DECLARATION",
		"JS_FOR_VARIABLE_DECLARATION",
		"JS_CLASS_DECLARATION",
		"JS_CLASS_EXPRESSION",
		"JS_CLASS_EXPORT_DEFAULT_DECLARATION",
	),
	run(node) {
		switch (node.kind) {
			case "JS_MODULE":
				return checkModule(node);
			case "JS_FUNCTION_BODY":
			case "JS_BLOCK_STATEMENT":
				return spacing(node.statements);
			case "JS_PARAMETERS":
				if (node.items.length > 4) {
					report(node, "引数は4個以内にしてください。");
				}
				break;
			case "TS_AS_EXPRESSION":
			case "TS_TYPE_ASSERTION_EXPRESSION":
				if (node.ty?.text !== "const") {
					report(node, "型アサーションを避けてください。");
				}
				break;
			case "JS_VARIABLE_DECLARATION":
			case "JS_FOR_VARIABLE_DECLARATION":
				if (node.kindToken === "let") {
					report(node, "let を避けてください。");
				}
				break;
			case "JS_CLASS_DECLARATION":
			case "JS_CLASS_EXPRESSION":
			case "JS_CLASS_EXPORT_DEFAULT_DECLARATION":
				report(node, "クラスを避けてください。");
				break;
			default:
				checkName(node);
		}
	},
});
