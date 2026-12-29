import { useEffect, useRef, useState } from "react";
import type { Media } from "./detect/collect";
import { fileBytes } from "./detect/length";
import { summary } from "./stream/summary";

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

type Info = Awaited<ReturnType<typeof summary>>;

export function useDetails({
	url,
	kind,
	preview,
	bytes,
}: Pick<Media, "url" | "kind" | "preview" | "bytes">) {
	const node = useRef<HTMLElement>(null);
	const [extra, setExtra] = useState<Partial<Info> & { bytes?: number }>({});
	const hasPoster = Boolean(preview);

	useEffect(() => {
		const target = node.current;

		if (!target || bytes || kind === "subtitle" || !/^https?:/.test(url)) {
			return;
		}

		const controller = new AbortController();
		const { signal } = controller;

		async function load() {
			try {
				const info =
					kind === "hls" || kind === "dash"
						? await summary(url, { signal, hasPoster })
						: { bytes: await measure(url, signal) };

				if (!signal.aborted) {
					setExtra(info);
				}
			} catch {
				// プレビューを取得できなくてもページから得た情報で保存できる。
				return;
			}
		}

		const observer = new IntersectionObserver(([entry]) => {
			if (entry.isIntersecting) {
				observer.disconnect();
				void load();
			}
		});
		observer.observe(target);

		return () => {
			observer.disconnect();
			controller.abort();
		};
	}, [url, kind, hasPoster, bytes]);

	return { node, extra };
}
