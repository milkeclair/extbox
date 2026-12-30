import { Icon, type IconProps } from "./Icon";

export function SlidersIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M3 7h4m4 0h10M3 17h10m4 0h4M7 4h4v6H7zM13 14h4v6h-4z" />
		</Icon>
	);
}
