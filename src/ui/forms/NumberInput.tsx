import styles from "@ui/styles/controls.module.css";
import { useState } from "react";

interface Props {
	label: string;
	value: number;
	onChange: (value: number) => void;
	min?: number;
	max?: number;
	step?: number;
}

export function NumberInput({ label, value, onChange, ...range }: Props) {
	const [draft, setDraft] = useState<string>();

	return (
		<input
			type="number"
			aria-label={label}
			className={styles.field}
			step="any"
			{...range}
			value={draft ?? value}
			onBlur={() => setDraft(undefined)}
			onChange={(event) => {
				const input = event.currentTarget;
				setDraft(input.value);

				if (input.validity.valid && Number.isFinite(input.valueAsNumber)) {
					onChange(input.valueAsNumber);
				}
			}}
		/>
	);
}
