import { Icon, type IconProps } from "./Icon";

export function CloseIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M6 6l12 12M6 18 18 6" />
		</Icon>
	);
}
