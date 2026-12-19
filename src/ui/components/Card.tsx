import type { ReactNode } from "react";
import s from "./controls.module.css";

export function Card({ children }: { children: ReactNode }) {
	return <section className={s.card}>{children}</section>;
}
