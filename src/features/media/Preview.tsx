import { useState } from "react";
import type { Media } from "./detect/collect";
import styles from "./Popup.module.css";

export function Preview({
	item,
	label,
}: {
	item: Pick<Media, "url" | "kind" | "preview">;
	label: string;
}) {
	const [failed, setFailed] = useState<string>();
	const src = item.kind === "image" ? item.url : item.preview;

	if (!src || src === failed) {
		return <span className={styles.placeholder}>{label}</span>;
	}

	return (
		<img
			src={src}
			alt=""
			loading="lazy"
			referrerPolicy="no-referrer"
			onError={() => setFailed(src)}
		/>
	);
}
