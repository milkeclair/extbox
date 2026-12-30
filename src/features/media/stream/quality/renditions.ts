import { highestFirst } from "./highestFirst";

export function renditions(lines: string[]) {
	const entries = lines.flatMap((line, index) => {
		if (!line.startsWith("#EXT-X-STREAM-INF:")) {
			return [];
		}

		const path = lines[index + 1]?.trim();

		if (!path || path.startsWith("#")) {
			throw Error("画質情報が不正です");
		}

		const size = line.match(/RESOLUTION=(\d+)x(\d+)/);
		const average = Number(line.match(/AVERAGE-BANDWIDTH=(\d+)/)?.[1] ?? 0);
		const peak = Number(line.match(/[:,]BANDWIDTH=(\d+)/)?.[1] ?? 0);
		const quality = {
			width: Number(size?.[1] ?? 0),
			height: Number(size?.[2] ?? 0),
			rate: average || peak,
		};

		return [{ line, path, quality }];
	});

	return entries.sort((left, right) =>
		highestFirst(left.quality, right.quality),
	);
}
