import { visible } from "@web/dom/traversal/visible";
import { type Box, snapshot } from "@web/geometry/snapshot";
import type { Scope } from "../../editor/ui/mode";
import { detect } from "./detect";
import { tracksFor } from "./track/forMode";
import { trackMembers } from "./track/members";

interface TargetOptions {
	host: Scope;
	items: HTMLElement[];
	managed: HTMLElement[];
}

export function dropTarget({ host, items, managed }: TargetOptions) {
	function pick(
		{ x, y }: { x: number; y: number },
		seen?: ReadonlySet<HTMLElement>,
	) {
		const tracks = tracksFor(host);
		const hit = detect({ x, y, host, ignore: items });
		const node = tracks
			? hit.path[hit.index]
			: (hit.path
					.slice(0, hit.index + 1)
					.find((item) => managed.includes(item)) ??
				hit.path.find(
					(item) => item.parentElement === items[0].parentElement,
				) ??
				hit.path[hit.index]);

		if (!node || seen?.has(node)) {
			return;
		}

		const group = trackMembers(host, node);

		return {
			node,
			group,
			tracks,
			measurement: measure([...items, ...group], managed),
		};
	}

	return { pick, resize: () => measure(items, managed) };
}

function* parents(item: HTMLElement): Generator<HTMLElement> {
	if (item.parentElement) {
		yield item.parentElement;
		yield* parents(item.parentElement);
	}
}

function regionRoot(items: HTMLElement[]) {
	return [...parents(items[0])].find((candidate) =>
		items.every((item) => candidate.contains(item)),
	);
}

function measure(items: HTMLElement[], managed: HTMLElement[]) {
	const boxes = new Map<HTMLElement, Box>();
	const paths = new Map<HTMLElement, HTMLElement[]>();
	const branches = new Map<HTMLElement, HTMLElement[]>();
	function record(node: HTMLElement) {
		if (!boxes.has(node)) {
			boxes.set(node, snapshot(node.getBoundingClientRect()));
			paths.set(node, [node, ...parents(node)]);
		}
	}
	const first = items[0];
	const siblings = adjacentNodes(first);

	for (const node of [...items, ...managed, ...siblings]) {
		record(node);
	}

	function visit(node: HTMLElement) {
		const children = visible(node);
		branches.set(node, children);

		for (const child of children) {
			record(child);

			if (
				!items.includes(child) &&
				items.some((item) => child.contains(item))
			) {
				visit(child);
			}
		}
	}
	const root = regionRoot(items);

	if (root && !items.includes(root)) {
		visit(root);
	}

	if (first.parentElement && !branches.has(first.parentElement)) {
		visit(first.parentElement);
	}

	const lines = first.parentElement
		? (branches.get(first.parentElement) ?? [])
		: [];
	function box(node: HTMLElement) {
		const rect = boxes.get(node);

		if (!rect) {
			throw Error("配置の計測対象がありません");
		}

		return rect;
	}

	function contains(parent: HTMLElement, node: HTMLElement) {
		return paths.get(node)?.includes(parent) ?? false;
	}

	return { box, contains, branches, adjacent: { lines, siblings }, root };
}
export type Measurement = ReturnType<typeof measure>;

type PickTarget = ReturnType<typeof dropTarget>["pick"];
export type DropTarget = NonNullable<ReturnType<PickTarget>>;

function adjacentNodes(first: HTMLElement) {
	return [first.previousElementSibling, first.nextElementSibling].filter(
		(node): node is HTMLElement => node instanceof HTMLElement,
	);
}
