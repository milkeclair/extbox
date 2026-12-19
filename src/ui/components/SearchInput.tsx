import type { ComponentProps } from "react";
import s from "./controls.module.css";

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
