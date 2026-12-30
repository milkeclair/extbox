import { Icon, type IconProps } from "./Icon";

export function UngroupIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M3 3h7v7H3zM14 14h7v7h-7zM15 3h6v6m0-6-6 6M9 21H3v-6m0 6 6-6" />
		</Icon>
	);
}
