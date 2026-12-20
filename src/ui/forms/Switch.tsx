import s from "@ui/styles/controls.module.css";

export function Switch({
	label,
	checked,
	onChange,
}: {
	label: string;
	checked: boolean;
	onChange: (enabled: boolean) => void;
}) {
	return (
		<input
			type="checkbox"
			role="switch"
			aria-checked={checked}
			className={s.toggle}
			aria-label={label}
			checked={checked}
			onChange={(e) => onChange(e.currentTarget.checked)}
		/>
	);
}
