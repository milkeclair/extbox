import { Icon, type IconProps } from "./Icon";

export function ResetIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M3 4v6h6M3 10a9 9 0 1 1 2 8" />
		</Icon>
	);
}
