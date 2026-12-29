import styles from "./Popup.module.css";

export function Preview({
	src,
	label,
	failed,
}: {
	src?: string;
	label: string;
	failed: (value: string) => void;
}) {
	if (!src) {
		return <span className={styles.placeholder}>{label}</span>;
	}

	return (
		<img
			key={src}
			src={src}
			alt=""
			loading="lazy"
			referrerPolicy="no-referrer"
			onError={() => failed(src)}
		/>
	);
}
