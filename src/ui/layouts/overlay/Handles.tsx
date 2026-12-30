interface PositionOptions {
	edge: string;
	start: string;
	end: string;
}

function position({ edge, start, end }: PositionOptions) {
	if (edge.includes(start)) {
		return "0";
	}

	return edge.includes(end) ? "100%" : "50%";
}

export function Handles({
	edges = ["nw", "n", "ne", "e", "se", "s", "sw", "w"],
}: {
	edges?: string[];
}) {
	return (
		<>
			{edges.map((edge) => (
				<i
					key={edge}
					data-edge={edge}
					style={{
						left: position({ edge, start: "w", end: "e" }),
						top: position({ edge, start: "n", end: "s" }),
						cursor: `${edge}-resize`,
					}}
				/>
			))}
		</>
	);
}
