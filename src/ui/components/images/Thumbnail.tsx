import styles from "./Thumbnail.module.css";

interface Props {
	src?: string;
	fallback: string;
	onError?: (src: string) => void;
}

export function Thumbnail({ src, fallback, onError }: Props) {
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
