import type { Media } from "./detect/collect";
import styles from "./Popup.module.css";

function duration(seconds: number) {
	const minute = 60;
	const minutes = Math.floor(seconds / minute);
	const pad = (value: number) => String(Math.floor(value)).padStart(2, "0");
	const time =
		minutes >= minute
			? `${Math.floor(minutes / minute)}:${pad(minutes % minute)}`
			: String(minutes);

	return `${time}:${pad(seconds % minute)}`;
}

function capacity(bytes: number) {
	const base = 1000;
	const units = ["B", "KB", "MB", "GB", "TB"];
	const index = Math.min(
		units.length - 1,
		Math.floor(Math.log(bytes) / Math.log(base)),
	);

	return `${Number((bytes / base ** index).toFixed(1))} ${units[index]}`;
}

export function Details({
	item,
	extension,
	estimate,
}: {
	item: Pick<Media, "dimensions" | "duration" | "bytes">;
	extension: string;
	estimate?: number;
}) {
	const { dimensions, bytes } = item;

	return (
		<div className={styles.details}>
			<span>{extension}</span>
			{item.duration !== undefined && <span>{duration(item.duration)}</span>}
			{dimensions && <span>{dimensions}</span>}
			{bytes && <span>{capacity(bytes)}</span>}
			{!bytes && estimate && <span>約{capacity(estimate)}</span>}
		</div>
	);
}
