import { ancestors } from "@web/traversal/ancestors";
import { port } from "./port";
import type { Cell } from "./regular";
import type { GridRule } from "./rule";
import { sequence } from "./sequence";

function offset(node: HTMLElement) {
	const transform = getComputedStyle(node).transform;
	const delta = transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;

	return node.offsetTop + delta;
}

function viewport(root: HTMLElement) {
	for (const parent of ancestors(root)) {
		if (
			/auto|scroll/.test(getComputedStyle(parent).overflowY) &&
			parent.scrollHeight > parent.clientHeight
		) {
			return {
				source: parent,
				height: parent.clientHeight,
				top: parent.getBoundingClientRect().top,
			};
		}
	}

	return {
		source: document.scrollingElement ?? document.documentElement,
		height: window.innerHeight,
		top: 0,
	};
}

function measure(
	cells: Cell[],
	{ width, rule }: { width: number; rule: GridRule },
) {
	const column = (width - rule.gap * (rule.count - 1)) / rule.count;
	// 仮想リストでは中身より先に項目の枠だけが描画される。
	const wrapper = rule.selector.split(":has(")[0];
	const specific = /\[(data-testid|role)=/.test(wrapper);
	const sorted = cells
		.map((cell) => ({
			...cell,
			y: offset(cell.node),
			full: cell.full && !(specific && cell.node.matches(wrapper)),
		}))
		.sort((first, second) => first.y - second.y);

	for (const { set, full } of sorted) {
		set("box-sizing", "border-box");
		set("min-width", "0px");
		set("width", `${full ? width : column}px`);
	}

	const items = sorted
		.map((cell) => ({
			...cell,
			size: cell.node.getBoundingClientRect().height,
		}))
		.filter((item) => item.size > 0);

	return { items, column };
}

function translate({ set, x, y }: { set: Cell["set"]; x: number; y: number }) {
	return (shift: number) => set("translate", `${x}px ${y + shift}px`);
}

type Arrange = ReturnType<typeof sequence>;
type Arrangement = ReturnType<Arrange>;
type Item = ReturnType<typeof measure>["items"][number];

function layers(
	items: Item[],
	{
		positions,
		column,
		rule,
		native,
	}: {
		positions: Arrangement["positions"];
		column: number;
		rule: Pick<GridRule, "gap">;
		native: boolean;
	},
) {
	const draws = [];

	for (const [index, item] of items.entries()) {
		const slot = positions[index];
		const x = slot.track * (column + rule.gap) - item.node.offsetLeft;
		const y = slot.offset - item.y;

		if (native) {
			item.set("translate", `${x}px calc(${y}px + var(--eb-offset))`);
		} else {
			const draw = translate({ set: item.set, x, y });
			draw(0);
			draws.push(draw);
		}
	}

	return draws;
}

function fallback(
	root: HTMLElement,
	{
		draws,
		delta,
	}: { draws: ReturnType<typeof layers>; delta: Arrangement["delta"] },
) {
	return () => {
		const current = viewport(root);
		const next =
			root.scrollTop + current.top - root.getBoundingClientRect().top;
		const shift = delta(next, current.height);

		for (const draw of draws) {
			draw(shift);
		}
	};
}

export function virtual(root: HTMLElement) {
	const arrange = sequence();
	const holder: { current?: ReturnType<typeof port> } = {};

	function close() {
		holder.current?.close();
		holder.current = undefined;
	}

	function draw(cells: Cell[], rule: GridRule) {
		const { items, column } = measure(cells, { width: root.clientWidth, rule });

		if (!items.length) {
			return;
		}

		const area = viewport(root);

		if (rule.count === 1 || root.parentElement?.children.length !== 1) {
			close();
		} else if (
			rule.direction === "vertical" &&
			area.source !== root &&
			root.clientHeight > area.height
		) {
			holder.current ??= port(root, area.source);
		}

		const active = holder.current;
		const bottom = active?.resize() ?? root.scrollHeight;
		const top =
			active?.frame.scrollTop ??
			root.scrollTop + area.top - root.getBoundingClientRect().top;
		const native = !!active;

		const { positions, delta, extent } = arrange(items, {
			rule,
			top,
			height: area.height,
			bottom,
			native,
		});
		const draws = layers(items, { positions, column, rule, native });

		return active
			? active.connect(extent, bottom)
			: fallback(root, { draws, delta });
	}

	return Object.assign(draw, { close, native: () => !!holder.current });
}
