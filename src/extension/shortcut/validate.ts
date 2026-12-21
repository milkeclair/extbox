const functionKey = /^F(?:[1-9]|1[0-2])$/;
const key =
	/^(?:[A-Z0-9]|Comma|Period|Home|End|PageUp|PageDown|Space|Insert|Delete|Up|Down|Left|Right)$/;

export function isShortcut(value: string) {
	if (value === "" || functionKey.test(value)) {
		return true;
	}

	const parts = value.split("+");
	const last = parts.pop();

	if (!last || !(key.test(last) || functionKey.test(last))) {
		return false;
	}

	return /^(?:Ctrl|Alt|Ctrl\+Alt|Ctrl\+Shift|Alt\+Shift)$/.test(
		parts.join("+"),
	);
}
