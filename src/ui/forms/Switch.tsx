import styles from "@ui/styles/controls.module.css";

export function Switch({
	label,
	checked,
	onChange,
}: {
	label: string;
	checked: boolean;
	onChange: (isEnabled: boolean) => void;
}) {
	return (
		<input
			type="checkbox"
			role="switch"
			aria-checked={checked}
			className={styles.toggle}
			aria-label={label}
			checked={checked}
			onChange={(event) => onChange(event.currentTarget.checked)}
		/>
	);
}
