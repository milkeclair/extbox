import { Icon, type IconProps } from "./Icon";

export function SimilarIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M3 3h18v6H3zM3 15h18v6H3zM6 12h12m-2-2 2 2-2 2M8 10l-2 2 2 2" />
		</Icon>
	);
}
