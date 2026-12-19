import type { ComponentProps } from "react";
import s from "./controls.module.css";

export function Select(props: ComponentProps<"select">) {
	return <select className={s.button} {...props} />;
}
