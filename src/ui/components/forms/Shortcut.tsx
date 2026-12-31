import { Button } from "@ui/components/actions/Button";
import { type KeyboardEvent, useState } from "react";
import styles from "./Input.module.css";

export function ShortcutInput({
	label,
	parse,
	value,
	onChange,
}: {
	label: string;
	parse: (
		event: KeyboardEvent<HTMLInputElement>,
	) => readonly string[] | undefined;
	value: string;
	onChange: (value: readonly string[]) => void;
}) {
	const [hint, setHint] = useState("");

	function capture(event: KeyboardEvent<HTMLInputElement>) {
		if (event.key === "Tab") {
			return;
		}

		event.preventDefault();

		if (event.repeat || event.nativeEvent.isComposing) {
			return;
		}

		if (event.key === "Escape") {
			return event.currentTarget.blur();
		}

		if (["Control", "Meta", "Alt", "Shift"].includes(event.key)) {
			return;
		}

		const shortcut = parse(event);

		if (!shortcut) {
			return setHint("使用できないキー");
		}

		onChange(shortcut);
		event.currentTarget.blur();
	}

	return (
		<div className={styles.input}>
			<input
				readOnly
				aria-label={label}
				value={hint || value}
				placeholder="未設定"
				onFocus={() => setHint("キーを入力")}
				onBlur={() => setHint("")}
				onKeyDown={capture}
			/>
			<Button
				disabled={!value}
				aria-label={`${label}を解除`}
				onClick={() => onChange([])}
			>
				解除
			</Button>
		</div>
	);
}
