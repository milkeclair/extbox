export function parseTheme(value: unknown) {
	if (value === "light" || value === "dark") {
		return value;
	}

	throw Error("テーマが不正です");
}
