import { Icon, type IconProps } from "./Icon";

export function MoveIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3" />
		</Icon>
	);
}
