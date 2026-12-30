import { Icon, type IconProps } from "./Icon";

export function LayersIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5" />
		</Icon>
	);
}
