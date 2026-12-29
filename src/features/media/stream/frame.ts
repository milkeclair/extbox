import { BufferSource, CanvasSink, Input, MP4, MPEG_TS } from "mediabunny";

export async function frame(blob: Blob) {
	const input = new Input({
		formats: [MPEG_TS, MP4],
		source: new BufferSource(await blob.arrayBuffer()),
	});

	try {
		const track = await input.getPrimaryVideoTrack();

		if (!track) {
			return;
		}

		const width = await track.getDisplayWidth();
		const height = await track.getDisplayHeight();
		const sink = new CanvasSink(track, { width: 240 });
		const sample = await sink.getCanvas(await track.getFirstTimestamp());
		const canvas = sample?.canvas;

		return {
			dimensions: `${width} × ${height}`,
			preview:
				canvas instanceof HTMLCanvasElement
					? canvas.toDataURL("image/jpeg")
					: undefined,
		};
	} finally {
		input.dispose();
	}
}
