import { Icon, type IconProps } from "./Icon";

export function ArrowDownIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M12 4v16m-7-7 7 7 7-7" />
		</Icon>
	);
}
