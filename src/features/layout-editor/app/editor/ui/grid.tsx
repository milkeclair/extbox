import { Button } from "@ui/components/actions/Button";
import { Stepper } from "@ui/components/forms/Stepper";
import { findCollection } from "@web/collection/find";
import { ancestors } from "@web/traversal/ancestors";
import { type GridRule, limits } from "../../layout/grid/rule";
import type { Layout } from "../../layout/render/canvas";
import type { Surface } from "./components/surface";
import { highlight } from "./highlight";
import type { Layers } from "./layers";

type Group = NonNullable<ReturnType<typeof findCollection>>;
type Change = (value: Partial<GridRule>) => void;

function target(node: HTMLElement, current: Layout) {
	for (const root of ancestors(node)) {
		const grid = current.get(root)?.collection?.grid;

		if (grid) {
			return { root, selector: grid.selector };
		}
	}

	return findCollection(node);
}

function GridControls({
	rule,
	change,
	hasGrid,
	isVirtual,
}: {
	rule: GridRule;
	change: Change;
	hasGrid: boolean;
	isVirtual: boolean;
}) {
	const vertical = rule.direction === "vertical";

	return (
		<>
			<strong>グリッド配置</strong>
			<Button
				aria-pressed={hasGrid && rule.mode === "grid"}
				onClick={() => change({ mode: "grid" })}
			>
				Grid
			</Button>
			<Button
				aria-pressed={hasGrid && rule.mode === "masonry"}
				onClick={() => change({ mode: "masonry" })}
			>
				Masonry
			</Button>
			<Button
				aria-pressed={vertical}
				onClick={() => change({ direction: "vertical" })}
			>
				縦スクロール
			</Button>
			<Button
				disabled={isVirtual}
				title={
					isVirtual
						? "この一覧はページ側が縦方向の表示位置を管理しています"
						: undefined
				}
				aria-pressed={!vertical}
				onClick={() => change({ direction: "horizontal" })}
			>
				横スクロール
			</Button>
			<Stepper
				label={vertical ? "列数" : "段数"}
				value={rule.count}
				range={{ min: 1, max: limits.count, step: 1 }}
				onChange={(count) => change({ count })}
			/>
			<Stepper
				label="間隔"
				value={rule.gap}
				unit="px"
				range={{ min: 0, max: limits.gap, step: 2 }}
				onChange={(gap) => change({ gap })}
			/>
		</>
	);
}

function members(root: HTMLElement, selector: string) {
	return [...root.children].filter(
		(node): node is HTMLElement =>
			node instanceof HTMLElement && node.matches(selector),
	);
}

export function gridPanel(ui: Pick<Surface, "display">) {
	const selection: { group?: Group } = {};

	return (
		layers: Pick<Layers, "current" | "actions">,
		items: HTMLElement[],
	) => {
		if (items.length) {
			selection.group = target(items[0], layers.current);
		}

		if (!selection.group?.root.isConnected || items.length > 1) {
			ui.display("panel", "一覧の項目を1つ選択してください");

			return;
		}

		const { root, selector } = selection.group;
		const previous = layers.current.get(root);
		const rule: GridRule = previous?.collection?.grid ?? {
			selector,
			mode: "grid",
			direction: "vertical",
			count: 2,
			gap: 12,
		};
		const nodes = () => members(root, selector);
		const isVirtual = nodes().some(
			(node) => getComputedStyle(node).position === "absolute",
		);

		function change(value: Partial<GridRule>) {
			const next = new Map(layers.current);
			next.set(root, {
				...previous,
				collection: { ...previous?.collection, grid: { ...rule, ...value } },
			});
			layers.actions.commit(next);
		}

		ui.display(
			"panel",
			<GridControls
				rule={rule}
				change={change}
				hasGrid={Boolean(previous?.collection?.grid)}
				isVirtual={isVirtual}
			/>,
		);

		return watchItems({ root, nodes, display: ui.display });
	};
}

function watchItems({
	root,
	nodes,
	display,
}: {
	root: HTMLElement;
	nodes: () => HTMLElement[];
	display: Surface["display"];
}) {
	const preview = { clear: highlight(display, nodes) };
	const changes = new MutationObserver(() => {
		preview.clear();
		preview.clear = highlight(display, nodes);
	});
	changes.observe(root, { childList: true });

	return () => {
		changes.disconnect();
		preview.clear();
	};
}
