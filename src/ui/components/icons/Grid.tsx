import { Icon, type IconProps } from "./Icon";

export function GridIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" />
		</Icon>
	);
}
