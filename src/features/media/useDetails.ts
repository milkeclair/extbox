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

export interface Resources {
	urls: ReadonlySet<string>;
	lists: ReadonlyMap<string, string>;
}

export function useDetails(
	{
		url,
		kind,
		preview,
		bytes,
	}: Pick<Media, "url" | "kind" | "preview" | "bytes">,
	resources: Resources,
) {
	const { urls, lists } = resources;
	const node = useRef<HTMLElement>(null);
	const [extra, setExtra] = useState<Partial<Info> & { bytes?: number }>({});
	const [errors, setErrors] = useState(new Set<string>());

	const poster = preview?.posters.find((value) => !errors.has(value));
	const image = kind === "image" ? url : poster || preview?.frame;
	const hasPoster = Boolean(image && !errors.has(image));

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
						? await summary(url, { signal, hasPoster, resources: urls, lists })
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
	}, [url, kind, hasPoster, bytes, urls, lists]);

	function failed(value: string) {
		setErrors((previous) => new Set(previous).add(value));
	}

	const src = hasPoster ? image : extra.preview;

	return {
		node,
		extra,
		src: src && !errors.has(src) ? src : undefined,
		failed,
	};
}
