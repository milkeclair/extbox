import { Button } from "@ui/components/actions/Button";
import { DownloadIcon } from "@ui/components/icons/Download";
import { Details } from "./Details";
import type { Media } from "./detect/collect";
import styles from "./Popup.module.css";
import { Preview } from "./Preview";

export function Card({
	item,
	label,
	save,
}: {
	item: Media;
	label: string;
	save: () => void;
}) {
	const stream = item.kind === "hls" || item.kind === "dash";
	const title = stream ? `${item.label} の画質を選択` : `${item.label} を保存`;

	return (
		<article className={styles.card}>
			<div className={styles.preview}>
				<Preview item={item} label={label} />
			</div>
			<div>
				<strong title={item.label}>{item.label}</strong>
				<Details item={item} />
			</div>
			<Button
				className={styles.download}
				aria-label={title}
				title={title}
				onClick={save}
			>
				<DownloadIcon />
			</Button>
		</article>
	);
}
