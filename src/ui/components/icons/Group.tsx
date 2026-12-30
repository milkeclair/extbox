import { Icon, type IconProps } from "./Icon";

export function GroupIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M3 3h12v6H9v6H3zM9 9h12v12H9z" />
		</Icon>
	);
}
