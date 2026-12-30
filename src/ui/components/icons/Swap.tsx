import { Icon, type IconProps } from "./Icon";

export function SwapIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M3 8h18l-4-4M21 16H3l4 4" />
		</Icon>
	);
}
