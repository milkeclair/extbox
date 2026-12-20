import s from "@ui/styles/controls.module.css";
import type { ComponentProps } from "react";

export function Select(props: ComponentProps<"select">) {
	return <select className={s.button} {...props} />;
}
