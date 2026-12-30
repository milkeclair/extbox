import { Icon, type IconProps } from "./Icon";

export function RedoIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="m15 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6v2" />
		</Icon>
	);
}
