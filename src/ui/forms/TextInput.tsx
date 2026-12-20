import styles from "@ui/styles/controls.module.css";
import { useState } from "react";

interface Props {
	label: string;
	value: string;
	onChange: (value: string) => void;
}

export function TextInput({ label, value, onChange }: Props) {
	// 同期通知で日本語の変換中に入力が巻き戻るのを防ぐ。
	const [draft, setDraft] = useState<string>();

	return (
		<input
			type="text"
			aria-label={label}
			className={styles.field}
			value={draft ?? value}
			onBlur={() => setDraft(undefined)}
			onChange={(event) => {
				setDraft(event.currentTarget.value);
				onChange(event.currentTarget.value);
			}}
		/>
	);
}
