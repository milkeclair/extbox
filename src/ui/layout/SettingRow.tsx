import styles from "@ui/styles/controls.module.css";
import type { ReactNode } from "react";

export function SettingRow({
	label,
	detail,
	children,
}: {
	label: string;
	detail?: string;
	children: ReactNode;
}) {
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
