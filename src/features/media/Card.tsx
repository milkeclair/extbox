import { Button } from "@ui/components/actions/Button";
import { DownloadIcon } from "@ui/components/icons/Download";
import type { Media } from "./detect/collect";
import styles from "./Popup.module.css";
import { Preview } from "./Preview";

interface CardProps {
	item: Media;
	label: string;
	selected: boolean;
	toggle?: () => void;
	save: () => void;
}

export function Card({ item, label, selected, toggle, save }: CardProps) {
	const title = toggle ? `${item.label} を保存` : `${item.label} の画質を選択`;
	const preview = <Preview item={item} label={label} />;

	return (
		<article className={styles.card}>
			{toggle ? (
				<Button
					className={styles.preview}
					aria-pressed={selected}
					aria-label={`${item.label} を選択`}
					onClick={toggle}
				>
					{preview}
				</Button>
			) : (
				<div className={styles.preview}>{preview}</div>
			)}
			<div className={styles.caption}>
				<div>
					<strong title={item.label}>{item.label}</strong>
					{item.dimensions && <small>{item.dimensions}</small>}
				</div>
				<Button
					className={styles.download}
					aria-label={title}
					title={title}
					onClick={save}
				>
					<DownloadIcon />
				</Button>
			</div>
		</article>
	);
}
