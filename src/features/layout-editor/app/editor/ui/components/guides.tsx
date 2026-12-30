import { ProgressRing } from "@ui/components/feedback/ProgressRing";
import { SwapIcon } from "@ui/components/icons/Swap";
import type { ReactNode } from "react";
import type { Guide } from "../../../layout/move/drop";

const labelWidth = 56;
const labelHeight = 40;
const offset = 16;
const diameter = 32;

function swap({ box, inset }: Pick<Guide, "box" | "inset">) {
	const left = Math.max(0, box.x + inset.width);
	const right = Math.min(innerWidth, box.x + box.width - inset.width);
	const height =
		Math.min(innerHeight, box.y + box.height - inset.height) -
		Math.max(0, box.y + inset.height);

	if (right - left < labelWidth || height < labelHeight) {
		return null;
	}

	const center = (left + right) / 2 - box.x - inset.width;
	const top = Math.max(0, -box.y - inset.height) + height / 2;

	return (
		<span style={{ left: center, top }}>
			<SwapIcon />
		</span>
	);
}

function region(guide: Guide, active?: Guide["active"]) {
	const { box, inset, axis, available } = guide;
	const colors = Object.fromEntries(
		available.map((side) => [
			`--${side}`,
			side === "center" ? "var(--swap)" : "var(--insert)",
		]),
	);
	const style = {
		left: box.x,
		top: box.y,
		width: box.width,
		height: box.height,
		borderWidth: `${inset.height}px ${inset.width}px`,
		"--dx": `${inset.width}px`,
		"--dy": `${inset.height}px`,
		...colors,
	};

	return (
		<div
			key={`${box.x}:${box.y}:${box.width}:${box.height}`}
			className="zone"
			style={style}
			data-axis={axis}
			data-active={active}
		>
			{available.map(
				(side) => side !== "center" && <i key={side} className={side} />,
			)}
			{available.includes("center") && swap(guide)}
		</div>
	);
}

export function guides(
	layer: HTMLElement,
	render: (content: ReactNode) => void,
) {
	const zones: {
		list: Guide[];
		current?: Guide;
		version: number;
		nodes: ReactNode;
	} = { list: [], version: 0, nodes: null };

	function list(entries: Guide[]) {
		zones.list = entries;
		zones.current = undefined;
		zones.nodes = entries.map((guide) => region(guide));
		render(zones.nodes);
	}

	function show(
		guide?: Guide,
		pointer?: { event: PointerEvent; waiting: boolean },
	) {
		layer.classList.toggle("drag", Boolean(pointer));

		if (guide !== zones.current) {
			zones.current = guide;
			zones.version += 1;
			zones.nodes = zones.list.map((item) =>
				region(item, item.box === guide?.box ? guide.active : undefined),
			);
		}

		const left = Math.min(
			innerWidth - diameter,
			(pointer?.event.clientX ?? 0) + offset,
		);
		const top = Math.min(
			innerHeight - diameter,
			(pointer?.event.clientY ?? 0) + offset,
		);

		render(
			<>
				{(!guide || pointer?.waiting) && zones.nodes}
				{pointer?.waiting && (
					<div key={zones.version} id="spinner" style={{ left, top }}>
						<ProgressRing />
					</div>
				)}
			</>,
		);
	}

	return {
		list,
		show,
		clear() {
			layer.classList.remove("drag");
			list([]);
		},
	};
}
