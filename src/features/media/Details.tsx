import { useEffect, useRef, useState } from "react";
import type { Media } from "./detect/collect";
import { fileBytes } from "./detect/length";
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

async function measure(url: string, signal: AbortSignal) {
	try {
		const response = await fetch(url, {
			method: "HEAD",
			credentials: "omit",
			redirect: "error",
			referrerPolicy: "no-referrer",
			signal,
		});

		return fileBytes(response.status, response.headers);
	} catch {
		return;
	}
}

export function Details({
	item,
}: {
	item: Pick<Media, "url" | "kind" | "dimensions" | "duration" | "bytes">;
}) {
	const node = useRef<HTMLDivElement>(null);
	const [size, setSize] = useState<number>();
	const { url, kind, bytes, dimensions } = item;
	const length = bytes ?? size;

	useEffect(() => {
		const target = node.current;

		if (
			!target ||
			bytes ||
			!["image", "video", "audio"].includes(kind) ||
			!/^https?:/.test(url)
		) {
			return;
		}

		const controller = new AbortController();
		const observer = new IntersectionObserver(([entry]) => {
			if (entry.isIntersecting) {
				observer.disconnect();
				void measure(url, controller.signal).then(setSize);
			}
		});
		observer.observe(target);

		return () => {
			observer.disconnect();
			controller.abort();
		};
	}, [url, kind, bytes]);

	return (
		<div ref={node} className={styles.details}>
			{item.duration !== undefined && <span>{duration(item.duration)}</span>}
			{dimensions && <span>{dimensions}</span>}
			{length && <span>{capacity(length)}</span>}
		</div>
	);
}
