import type { ComponentProps } from "react";
import s from "./controls.module.css";

export function Button(props: ComponentProps<"button">) {
	return <button type="button" className={s.button} {...props} />;
}
