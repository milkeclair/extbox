import styles from "@ui/styles/controls.module.css";
import type { ReactNode } from "react";

export function Card({ children }: { children: ReactNode }) {
	return <section className={styles.card}>{children}</section>;
}
