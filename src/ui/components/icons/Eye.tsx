import { Icon, type IconProps } from "./Icon";

export function EyeIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M2 12Q12 -4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0" />
		</Icon>
	);
}
