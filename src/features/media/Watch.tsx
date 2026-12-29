import { Button } from "@ui/components/actions/Button";
import { useEffect, useRef, useState } from "react";
import type { Media } from "./detect/collect";
import { watch } from "./detect/watch";
import { List } from "./List";

export function Watch({ tabId, origin }: { tabId: number; origin: string }) {
	const current = useRef<AbortController | null>(null);
	const [running, setRunning] = useState(false);
	const [items, setItems] = useState<Media[]>([]);
	const [message, setMessage] = useState("");

	function stop() {
		current.current?.abort();
		setRunning(false);
	}

	useEffect(() => {
		function removed(id: number) {
			if (id === tabId) {
				stop();
			}
		}
		browser.tabs.onRemoved.addListener(removed);

		return () => {
			current.current?.abort();
			browser.tabs.onRemoved.removeListener(removed);
		};
	}, [tabId]);

	function start() {
		const controller = new AbortController();
		current.current = controller;
		setRunning(true);
		setMessage("");
		watch({ tabId, origin, signal: controller.signal, update: setItems }).catch(
			() => {
				stop();
				setMessage("対象サイトへのアクセスを確認してください");
			},
		);
	}

	return (
		<>
			<Button onClick={running ? stop : start}>
				{running ? "検出を停止" : "通信から検出を開始"}
			</Button>
			{running && <p>元のタブでメディアを再生してください。</p>}
			{items.length > 0 && (
				<List
					items={items}
					tabId={tabId}
					run={(task) =>
						void task.catch(() => setMessage("保存できませんでした"))
					}
				/>
			)}
			{message && <p role="status">{message}</p>}
		</>
	);
}
