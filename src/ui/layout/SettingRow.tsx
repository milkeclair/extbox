import styles from "@ui/styles/controls.module.css";
import type { ReactNode } from "react";

interface Props {
	label: string;
	detail?: string;
	children: ReactNode;
}

export function SettingRow({ label, detail, children }: Props) {
	return (
		<div className={styles.row}>
			<div>
				<strong>{label}</strong>
				{detail && <p>{detail}</p>}
			</div>
			{children}
		</div>
	);
}
