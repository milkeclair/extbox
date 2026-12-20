import s from "@ui/styles/controls.module.css";
import type { ComponentProps } from "react";

export function Button(props: ComponentProps<"button">) {
	return <button type="button" className={s.button} {...props} />;
}
