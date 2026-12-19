import type { ComponentProps, ReactNode } from "react";
import s from "./controls.module.css";

export function Button(props: ComponentProps<"button">) {
	return <button type="button" className={s.button} {...props} />;
}

export function Card({ children }: { children: ReactNode }) {
	return <section className={s.card}>{children}</section>;
}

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

export function SearchInput(props: ComponentProps<"input">) {
	return (
		<input
			className={s.search}
			type="search"
			aria-label="機能を検索"
			placeholder="機能名やキーワードで検索"
			{...props}
		/>
	);
}

export function Select(props: ComponentProps<"select">) {
	return <select className={s.button} {...props} />;
}
