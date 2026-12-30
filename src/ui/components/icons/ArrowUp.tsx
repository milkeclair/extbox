import { Icon, type IconProps } from "./Icon";

export function ArrowUpIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M12 20V4m-7 7 7-7 7 7" />
		</Icon>
	);
}
