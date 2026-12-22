import styles from "@ui/styles/controls.module.css";
import type { ComponentProps } from "react";

export function SelectInput(props: ComponentProps<"select">) {
	return <select className={styles.search} {...props} />;
}
