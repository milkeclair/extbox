import styles from "@ui/styles/controls.module.css";
import type { ComponentProps } from "react";

export function SearchInput(props: ComponentProps<"input">) {
	return (
		<input
			className={styles.search}
			type="search"
			aria-label="機能を検索"
			placeholder="機能名やキーワードで検索"
			{...props}
		/>
	);
}
