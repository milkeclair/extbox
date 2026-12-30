import styles from "./Thumbnail.module.css";

export function Thumbnail({
	src,
	fallback,
	onError,
}: {
	src?: string;
	fallback: string;
	onError?: (src: string) => void;
}) {
	return (
		<div className={styles.thumbnail}>
			{src ? (
				<img
					key={src}
					src={src}
					alt=""
					loading="lazy"
					referrerPolicy="no-referrer"
					onError={() => onError?.(src)}
				/>
			) : (
				<span className={styles.placeholder}>{fallback}</span>
			)}
		</div>
	);
}
