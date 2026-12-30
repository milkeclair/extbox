import { Icon, type IconProps } from "./Icon";

export function UndoIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2" />
		</Icon>
	);
}
