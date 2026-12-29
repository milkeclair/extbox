import type { PanelProps } from "@extension/feature/panel";
import { Button } from "@ui/components/actions/Button";
import { Checkbox } from "@ui/components/forms/Checkbox";
import { SelectInput } from "@ui/components/forms/SelectInput";
import { useState } from "react";
import type { Media } from "./detect/collect";
import styles from "./Popup.module.css";
import { download } from "./save/download";
import { openStream } from "./save/open";

const labels = {
	image: "画像",
	video: "動画",
	audio: "音声",
	subtitle: "字幕",
	hls: "HLS",
	dash: "DASH",
};

function toggle(selected: Set<string>, url: string) {
	const next = new Set(selected);

	if (next.has(url)) {
		next.delete(url);
	} else {
		next.add(url);
	}

	return next;
}

export function List({
	items,
	tabId,
	run,
}: {
	items: Media[];
	tabId: number;
	run: PanelProps["run"];
}) {
	const [filter, setFilter] = useState("");
	const [selected, setSelected] = useState(new Set<string>());
	const visible = items.filter((item) => !filter || item.kind === filter);
	const files = visible.filter(
		(item) => item.kind !== "hls" && item.kind !== "dash",
	);
	const streams = visible.filter(
		(item) => item.kind === "hls" || item.kind === "dash",
	);

	const chosen = files.filter((item) => selected.has(item.url));

	async function save() {
		for (const file of chosen) {
			await download(file.url, tabId);
		}

		setSelected(new Set());
	}

	if (!items.length) {
		return <p>メディアが見つかりません</p>;
	}

	return (
		<>
			<SelectInput
				aria-label="種類"
				value={filter}
				onChange={(event) => setFilter(event.currentTarget.value)}
			>
				<option value="">すべて ({items.length})</option>
				{[...new Set(items.map((item) => item.kind))].map((type) => (
					<option key={type} value={type}>
						{labels[type]}
					</option>
				))}
			</SelectInput>
			<div className={styles.list}>
				{streams.map((item) => (
					<div key={item.url} className={styles.item}>
						<span title={item.label}>
							{item.label}
							<small>{labels[item.kind]}</small>
						</span>
						<Button onClick={() => run(openStream(item.url))}>
							配信を開く
						</Button>
					</div>
				))}
				{files.map((item) => (
					<div key={item.url} className={styles.item}>
						<Checkbox
							checked={selected.has(item.url)}
							onChange={() => setSelected(toggle(selected, item.url))}
						>
							<span title={item.label}>
								{item.label}
								<small>
									{labels[item.kind]} {item.dimensions}
								</small>
							</span>
						</Checkbox>
						<Button onClick={() => run(download(item.url, tabId))}>保存</Button>
					</div>
				))}
			</div>
			{files.length > 0 && (
				<div className={styles.tools}>
					<Button
						onClick={() =>
							setSelected(
								chosen.length === files.length
									? new Set()
									: new Set(files.map((file) => file.url)),
							)
						}
					>
						{chosen.length === files.length ? "選択解除" : "すべて選択"}
					</Button>
					<Button disabled={!chosen.length} onClick={() => run(save())}>
						選択を保存 ({chosen.length})
					</Button>
				</div>
			)}
		</>
	);
}
