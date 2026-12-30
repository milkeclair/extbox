import { IconButton } from "@ui/components/actions/IconButton";
import { DownloadIcon } from "@ui/components/icons/Download";
import { Thumbnail } from "@ui/components/images/Thumbnail";
import { Details } from "./Details";
import type { Media } from "./detect/collect";
import styles from "./Popup.module.css";
import { type Resources, useDetails } from "./useDetails";

export function Card({
	resources,
	item,
	label,
	save,
}: {
	resources: Resources;
	item: Media;
	label: string;
	save: (manifest?: string) => void;
}) {
	const { node, extra, src, failed } = useDetails(item, resources);
	const stream = item.kind === "hls" || item.kind === "dash";
	const title = `${item.label} を保存`;

	return (
		<article ref={node} className={styles.card}>
			<Thumbnail
				src={src}
				onError={failed}
				fallback={stream ? item.kind.toUpperCase() : label}
			/>
			<div>
				<strong title={item.label}>{item.label}</strong>
				<Details
					item={{
						dimensions: extra.dimensions ?? item.dimensions,
						duration: extra.duration ?? item.duration,
						bytes: item.bytes ?? extra.bytes,
					}}
					extension={label}
					estimate={extra.estimate}
				/>
			</div>
			<IconButton
				className={styles.download}
				label={title}
				icon={DownloadIcon}
				onClick={() => save(extra.manifest)}
			/>
		</article>
	);
}
