import { formatShortcut } from "@core/shortcut/format";
import { shortcutFromEvent } from "@core/shortcut/fromEvent";
import { Button } from "@ui/actions/Button";
import { type KeyboardEvent, useState } from "react";
import styles from "./Input.module.css";

interface Props {
	label: string;
	value: string;
	onChange: (value: string) => void;
}

export function ShortcutInput({ label, value, onChange }: Props) {
	const [hint, setHint] = useState("");
	const mac = navigator.platform.startsWith("Mac");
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

		const shortcut = shortcutFromEvent({ event, isMac: mac });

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
				value={hint || formatShortcut(value, mac)}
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
