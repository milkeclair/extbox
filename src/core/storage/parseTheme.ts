export function parseTheme(value: unknown) {
	if (value === "light" || value === "dark" || value === "system") return value;
	throw Error("テーマが不正です");
}
