import { Icon, type IconProps } from "./Icon";

export function TrashIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7" />
		</Icon>
	);
}
