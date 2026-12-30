import { Button } from "@ui/components/actions/Button";
import type { Preset } from "../../presets/snapshot/capture";
import { resolveEntries } from "../../presets/snapshot/resolveEntries";
import type { Surface } from "./components/surface";

export interface Missing {
	entries: Preset["entries"];
	selected?: HTMLElement;
	attach: (index: number, node: HTMLElement) => void;
}

function detail(entry: Preset["entries"][number]) {
	const { patch, selector } = entry;
	const tag =
		entry.shape?.path.at(-1) ?? selector.split(":has(")[0].split(" > ").at(-1);
	const labels = [
		patch.hidden === true && "非表示",
		patch.hidden === false && "表示",
		patch.flow !== undefined && "並べ替え",
		patch.group && "グループ",
		patch.grid && "グリッド配置",
		patch.widths && "類似要素の幅",
		patch.locked && "位置固定",
		patch.scroll && "内部スクロール",
		patch.width && `幅 ${Math.round(patch.width)}px`,
		patch.height && `高さ ${Math.round(patch.height)}px`,
	];

	return [tag?.match(/^[a-z0-9-]+/i)?.[0], ...labels].filter(Boolean).join(" ");
}

export function MissingLayers({
	say,
	recovery: { entries, selected, attach },
}: {
	say: Surface["say"];
	recovery: Missing;
}) {
	const targets = resolveEntries(entries);
	const count = targets.filter((node) => !node).length;

	function assign(index: number) {
		if (!selected) {
			say("再指定する要素を1つ選択してください");

			return;
		}

		try {
			attach(index, selected);
		} catch (error) {
			say(error instanceof Error ? error.message : "再指定できません");
		}
	}

	return (
		<>
			{count > 0 && <strong>未検出（{count}）</strong>}
			{entries.map((entry, index) =>
				targets[index] ? null : (
					<Button
						className="wide"
						key={entry.selector}
						onClick={() => assign(index)}
					>
						{index + 1}　{detail(entry)}　再指定
					</Button>
				),
			)}
		</>
	);
}
