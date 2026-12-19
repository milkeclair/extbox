import type { ReactNode } from "react";
import styles from "./Settings.module.css";

export default function Settings({ children }: { children: ReactNode }) {
	return <div className={styles.settings}>{children}</div>;
}
