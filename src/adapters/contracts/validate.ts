const modifiers = ["Primary", "Control", "Alt", "Shift"] as const;
type Modifier = (typeof modifiers)[number];
type Digit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
type FunctionKey =
	`F${"1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "11" | "12"}`;
type Letter =
	| "A"
	| "B"
	| "C"
	| "D"
	| "E"
	| "F"
	| "G"
	| "H"
	| "I"
	| "J"
	| "K"
	| "L"
	| "M"
	| "N"
	| "O"
	| "P"
	| "Q"
	| "R"
	| "S"
	| "T"
	| "U"
	| "V"
	| "W"
	| "X"
	| "Y"
	| "Z";
type Key =
	| Letter
	| `${Digit}`
	| FunctionKey
	| "Comma"
	| "Period"
	| "Home"
	| "End"
	| "PageUp"
	| "PageDown"
	| "Space"
	| "Insert"
	| "Delete"
	| "Up"
	| "Down"
	| "Left"
	| "Right";
export type Shortcut =
	| readonly []
	| readonly [FunctionKey]
	| readonly [Modifier, Key]
	| readonly [Modifier, Modifier, Key];

const functionKey = /^F(?:[1-9]|1[0-2])$/;
function valid(parts: readonly string[]): parts is Shortcut {
	const last = parts.at(-1);

	if (!last) {
		return parts.length === 0;
	}

	if (parts.length === 1) {
		return functionKey.test(last);
	}

	const key =
		/^(?:[A-Z0-9]|Comma|Period|Home|End|PageUp|PageDown|Space|Insert|Delete|Up|Down|Left|Right)$/;

	return (
		(key.test(last) || functionKey.test(last)) &&
		/^(?:(?:Primary|Control)(?:\+(?:Alt|Shift))?|Alt(?:\+Shift)?)$/.test(
			parts.slice(0, -1).join("+"),
		)
	);
}

export function parseShortcut(value: unknown): Shortcut | undefined {
	if (value === "") {
		return [];
	}

	const parts = typeof value === "string" ? value.split("+") : value;

	if (
		!Array.isArray(parts) ||
		!parts.every((key) => typeof key === "string" && key && !key.includes("+"))
	) {
		return;
	}

	const keys: string[] = parts.map((key) => (key === "Ctrl" ? "Primary" : key));
	const last = keys.pop();
	const ordered = modifiers.filter((key) => keys.includes(key));

	if (ordered.length !== keys.length) {
		return;
	}

	const result = last ? [...ordered, last] : [];

	if (valid(result)) {
		return result;
	}
}
