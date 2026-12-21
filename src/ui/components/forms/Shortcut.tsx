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
	parse: (event: KeyboardEvent<HTMLInputElement>) => string | undefined;
	value: string;
	onChange: (value: string) => void;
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
			return setHint("修飾キーと英数字などを押してください");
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
				onFocus={() => setHint("キーを押してください")}
				onBlur={() => setHint("")}
				onKeyDown={capture}
			/>
			<Button
				disabled={!value}
				aria-label={`${label}を解除`}
				onClick={() => onChange("")}
			>
				解除
			</Button>
		</div>
	);
}
