import { Icon, type IconProps } from "./Icon";

export function GripIcon(props: IconProps) {
	return (
		<Icon strokeWidth="4" {...props}>
			<path d="M8 5h0 M16 5h0 M8 12h0 M16 12h0 M8 19h0 M16 19h0" />
		</Icon>
	);
}
