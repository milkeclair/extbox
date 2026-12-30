import { Icon, type IconProps } from "./Icon";

export function DownloadIcon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
		</Icon>
	);
}
