import type { ComponentProps, ComponentType } from "react";
import type { IconProps } from "../icons/Icon";
import { Button } from "./Button";

type Props = Omit<ComponentProps<typeof Button>, "children" | "aria-label"> & {
	label: string;
	icon: ComponentType<IconProps>;
};

export function IconButton({ label, icon: SymbolIcon, ...props }: Props) {
	return (
		<Button title={label} aria-label={label} {...props}>
			<SymbolIcon />
		</Button>
	);
}
