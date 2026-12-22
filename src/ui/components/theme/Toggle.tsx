import { MoonIcon } from "@ui/components/icons/Moon";
import { SunIcon } from "@ui/components/icons/Sun";
import styles from "./Toggle.module.css";

type Theme = "light" | "dark";

export function ThemeToggle({
	value,
	onChange,
}: {
	value: Theme;
	onChange: (theme: Theme) => void;
}) {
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
