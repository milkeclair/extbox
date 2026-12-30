import { Button } from "@ui/components/actions/Button";

interface Appearance {
	hidden?: boolean;
	scroll?: boolean;
	locked?: boolean;
}
export interface Properties {
	items: HTMLElement[];
	current: Appearance & { group?: string };
	change: (patch: Appearance) => void;
}

export function PropertiesPanel({ items, current, change }: Properties) {
	const first = items[0];

	if (!first) {
		return "ページ上でブロックを選択してください";
	}

	const box = first.getBoundingClientRect();
	const title =
		items.length > 1
			? `${items.length} 件を選択中`
			: `${first.localName}　${Math.round(box.width)} × ${Math.round(box.height)}`;

	return (
		<>
			<strong>{title}</strong>
			<Button onClick={() => change({ scroll: !current.scroll })}>
				{current.scroll ? "スクロール解除" : "内部スクロール"}
			</Button>
			<Button onClick={() => change({ locked: !current.locked })}>
				{current.locked ? "固定解除" : "移動をロック"}
			</Button>
			<Button onClick={() => change({ hidden: true })}>非表示</Button>
		</>
	);
}
