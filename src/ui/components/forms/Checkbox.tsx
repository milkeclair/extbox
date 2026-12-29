import type { ComponentProps } from "react";

export function Checkbox({
	children,
	...props
}: Omit<ComponentProps<"input">, "type">) {
	return (
		<label>
			<input type="checkbox" {...props} />
			{children}
		</label>
	);
}
