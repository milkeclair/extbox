import { arrange, type Strip, type Tile } from "./arrange";

export type Position = "left" | "right" | "top" | "bottom" | "center";
interface Move {
	selected?: number[];
	source: number;
	target: number;
	position: Position;
}

const gap = 8;

function replace(
	tile: Tile,
	change: (index: number) => Tile | undefined,
): Tile | undefined {
	if (typeof tile === "number") {
		return change(tile);
	}

	const parts = tile.parts.flatMap((part) => {
		const child = replace(part.tile, change);

		return child === undefined ? [] : [{ ...part, tile: child }];
	});

	return parts.length > 1 ? { ...tile, parts } : parts[0]?.tile;
}

function exchange(tile: Tile, { source, target }: Move): Tile {
	if (typeof tile === "number") {
		if (tile === source) {
			return target;
		}

		return tile === target ? source : tile;
	}

	const first = tile.parts.find((part) => part.tile === source);
	const second = tile.parts.find((part) => part.tile === target);
	const parts = tile.parts.map((part) => {
		if (first && second) {
			if (part === first) {
				return second;
			}

			return part === second ? first : part;
		}

		return {
			...part,
			tile: exchange(part.tile, { source, target, position: "center" }),
		};
	});

	return { ...tile, parts };
}

function direction(position: Position) {
	return position === "left" || position === "right" ? "width" : "height";
}

// 同じ並びの中で位置を変えるときは、分割せずに幅や高さを持ったまま移す。
function reorder(tree: Tile, change: Move): Strip | undefined {
	if (typeof tree === "number") {
		return;
	}

	const { source, target, position } = change;
	const moving = tree.parts.find((part) => part.tile === source);
	const parts = tree.parts.filter((part) => part !== moving);
	const index = parts.findIndex((part) => part.tile === target);

	if (moving && index >= 0 && tree.axis === direction(position)) {
		const before = position === "left" || position === "top";
		parts.splice(before ? index : index + 1, 0, moving);

		return { ...tree, parts };
	}

	for (const part of tree.parts) {
		const nested = reorder(part.tile, change);

		if (nested) {
			return {
				...tree,
				parts: tree.parts.map((item) =>
					item === part ? { ...item, tile: nested } : item,
				),
			};
		}
	}
}

function insert({ source, target, position }: Move): Strip {
	const axis = direction(position);
	const order =
		position === "left" || position === "top"
			? [source, target]
			: [target, source];

	return { axis, gap, parts: order.map((tile) => ({ tile, weight: 1 })) };
}

function single(tree: Tile, change: Move) {
	const { source, target, position } = change;
	const members = arrange.leaves(tree);

	if (
		source === target ||
		!members.includes(source) ||
		!members.includes(target)
	) {
		return;
	}

	if (position === "center") {
		return exchange(tree, change);
	}

	return (
		reorder(tree, change) ??
		replace(tree, (index) => {
			if (index === source) {
				return;
			}

			return index === target ? insert(change) : index;
		})
	);
}

// 複数選択を一つの枝にまとめて移動し、その中の並びとサイズ比を保つ。
export function move(tree: Tile, change: Move) {
	const { selected, source } = change;

	if (!selected || selected.length < 2) {
		return single(tree, change);
	}

	const group = replace(tree, (index) =>
		selected.includes(index) ? index : undefined,
	);
	const rest = replace(tree, (index) =>
		index !== source && selected.includes(index) ? undefined : index,
	);

	if (group === undefined || rest === undefined) {
		return;
	}

	const moved = single(rest, change);

	if (moved !== undefined) {
		return replace(moved, (index) => (index === source ? group : index));
	}
}
