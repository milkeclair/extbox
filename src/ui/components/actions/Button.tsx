import styles from "@ui/styles/controls.module.css";
import type { ComponentProps } from "react";

export function Button(props: ComponentProps<"button">) {
	return <button type="button" className={styles.button} {...props} />;
}
