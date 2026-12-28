import { ancestors } from "@web/traversal/ancestors";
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
				height: parent.clientHeight,
				top: parent.getBoundingClientRect().top,
			};
		}
	}

	return { height: window.innerHeight, top: 0 };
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

export function virtual(root: HTMLElement) {
	const arrange = sequence();

	return (cells: Cell[], rule: GridRule) => {
		const { items, column } = measure(cells, { width: root.clientWidth, rule });

		if (!items.length) {
			return;
		}

		const area = viewport(root);
		const top = root.scrollTop + area.top - root.getBoundingClientRect().top;
		const { positions, delta } = arrange(items, {
			rule,
			top,
			height: area.height,
			bottom: root.scrollHeight,
		});

		const layers = items.map(({ set, y, node }, index) => {
			const slot = positions[index];
			const x = slot.track * (column + rule.gap) - node.offsetLeft;

			return translate({ set, x, y: slot.offset - y });
		});

		for (const draw of layers) {
			draw(0);
		}

		return () => {
			const current = viewport(root);
			const next =
				root.scrollTop + current.top - root.getBoundingClientRect().top;
			const shift = delta(next, current.height);

			for (const draw of layers) {
				draw(shift);
			}
		};
	};
}
