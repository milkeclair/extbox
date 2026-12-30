import type { PanelProps } from "@extension/feature/panel";
import { Tabs } from "@ui/components/forms/Tabs";
import { useState } from "react";
import { Card } from "./Card";
import type { Media } from "./detect/collect";
import { kind } from "./detect/kind";
import styles from "./Popup.module.css";
import { download } from "./save/download";
import { filename } from "./save/filename";
import type { Resources } from "./useDetails";

const labels = {
	image: "画像",
	video: "動画",
	audio: "音声",
	subtitle: "字幕",
	hls: "HLS",
	dash: "DASH",
};

const options: { value: Media["kind"]; label: string }[] = [
	{ value: "video", label: labels.video },
	{ value: "image", label: labels.image },
	{ value: "audio", label: labels.audio },
	{ value: "subtitle", label: labels.subtitle },
];

function isStream(kind: Media["kind"]) {
	return kind === "hls" || kind === "dash";
}

function fileInfo(item: Pick<Media, "url" | "label" | "kind">) {
	const source = new URL(item.url);
	const ext =
		/^https?:$/.test(source.protocol) && kind(item.url)
			? source.pathname.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase()
			: undefined;
	const stream = isStream(item.kind);
	const output = stream ? "mp4" : ext;

	return {
		extension: ext || labels[item.kind],
		name: output ? filename(item.label, output) : undefined,
	};
}

interface ListProps {
	resources: Resources;
	items: Media[];
	tabId: number;
	run: PanelProps["run"];
	open: (source: { url: string; filename: string; manifest?: string }) => void;
}

export function List({ resources, items, tabId, run, open }: ListProps) {
	const [filter, setFilter] = useState("");
	const groups = Map.groupBy<string, Media>(items, ({ kind }) =>
		isStream(kind) ? "video" : kind,
	);
	const first = options.find((option) => groups.has(option.value))?.value;
	const current = filter || first || "video";
	const visible = groups.get(current) ?? [];

	return (
		<>
			<Tabs
				label="種類"
				value={current}
				onChange={setFilter}
				options={options}
			/>
			<div className={styles.list} key={current}>
				{!visible.length && <p>メディアが見つかりません</p>}
				{visible.map((item) => {
					const stream = isStream(item.kind);
					const { extension, name } = fileInfo(item);

					return (
						<Card
							key={item.url}
							resources={resources}
							item={name ? { ...item, label: name } : item}
							label={extension}
							save={(manifest) =>
								stream
									? open({
											url: item.url,
											filename: name ?? "media.mp4",
											manifest,
										})
									: run(download(item.url, { tabId, filename: name }))
							}
						/>
					);
				})}
			</div>
		</>
	);
}
