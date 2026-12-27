import { inline } from "@web/style/inline";

export function styles(node: HTMLElement) {
	const source = inline(node);
	const values = new Map<string, { input: string; applied: string }>();

	function write(key: string, value: string) {
		const previous = values.get(key);

		if (
			previous?.input === value &&
			node.style.getPropertyValue(key) === previous.applied &&
			node.style.getPropertyPriority(key) === "important"
		) {
			return;
		}

		if (!values.has(key)) {
			source.set(key, value);
		} else {
			node.style.setProperty(key, value, "important");
		}

		values.set(key, {
			input: value,
			applied: node.style.getPropertyValue(key),
		});
	}

	// 個別に指定されていた行・列の終端や間隔も解除時に戻す。
	function set(key: string, value: string) {
		if (key === "grid-column" || key === "grid-row") {
			const [start, end = "auto"] = value.split(" / ");
			write(`${key}-start`, start);
			write(`${key}-end`, end);

			return;
		}

		write(key, value);
	}

	return { set, restore: source.restore };
}

export type SetStyle = ReturnType<typeof styles>["set"];
