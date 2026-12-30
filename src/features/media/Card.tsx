import { Button } from "@ui/components/actions/Button";
import { DownloadIcon } from "@ui/components/icons/Download";
import { Details } from "./Details";
import type { Media } from "./detect/collect";
import styles from "./Popup.module.css";
import { Preview } from "./Preview";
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
			<div className={styles.preview}>
				<Preview
					src={src}
					failed={failed}
					label={stream ? item.kind.toUpperCase() : label}
				/>
			</div>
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
			<Button
				className={styles.download}
				aria-label={title}
				title={title}
				onClick={() => save(extra.manifest)}
			>
				<DownloadIcon />
			</Button>
		</article>
	);
}
