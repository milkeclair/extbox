import { useId } from "react";
import styles from "./Tabs.module.css";

export function Tabs({
	label,
	options,
	value,
	onChange,
}: {
	label: string;
	options: { label: string; value: string }[];
	value: string;
	onChange: (value: string) => void;
}) {
	const name = useId();

	return (
		<div className={styles.tabs} role="radiogroup" aria-label={label}>
			{options.map((option) => (
				<label key={option.value}>
					<input
						type="radio"
						name={name}
						checked={value === option.value}
						onChange={() => onChange(option.value)}
					/>
					{option.label}
				</label>
			))}
		</div>
	);
}
