import styles from "./ThemeToggle.module.css";

type Theme = "light" | "dark";

interface Props {
	value: Theme;
	onChange: (theme: Theme) => void;
}

export function ThemeToggle({ value, onChange }: Props) {
	return (
		<div className={styles.toggle}>
			<label title="ライト">
				<input
					type="radio"
					name="theme"
					aria-label="ライト"
					checked={value === "light"}
					onChange={() => onChange("light")}
				/>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<circle cx="12" cy="12" r="4" />
					<path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
				</svg>
			</label>
			<label title="ダーク">
				<input
					type="radio"
					name="theme"
					aria-label="ダーク"
					checked={value === "dark"}
					onChange={() => onChange("dark")}
				/>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="M20.7 14.2A9 9 0 0 1 9.8 3.3a9 9 0 1 0 10.9 10.9Z" />
				</svg>
			</label>
		</div>
	);
}
