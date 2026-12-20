import s from "@ui/styles/controls.module.css";
import type { ReactNode } from "react";

export function Card({ children }: { children: ReactNode }) {
	return <section className={s.card}>{children}</section>;
}
