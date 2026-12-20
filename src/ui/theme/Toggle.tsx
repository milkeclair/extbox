import { MoonIcon } from "@ui/icons/Moon";
import { SunIcon } from "@ui/icons/Sun";
import styles from "./Toggle.module.css";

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
				<SunIcon />
			</label>
			<label title="ダーク">
				<input
					type="radio"
					name="theme"
					aria-label="ダーク"
					checked={value === "dark"}
					onChange={() => onChange("dark")}
				/>
				<MoonIcon />
			</label>
		</div>
	);
}
