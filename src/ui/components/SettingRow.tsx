import type { ReactNode } from "react";
import s from "./controls.module.css";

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
		<div className={s.row}>
			<div>
				<strong>{label}</strong>
				{detail && <p>{detail}</p>}
			</div>
			{children}
		</div>
	);
}
