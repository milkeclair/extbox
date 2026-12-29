interface Segment {
	time: number;
	duration: number;
}
const limit = 100000;

function repeat({
	time,
	duration,
	count,
}: {
	time: number;
	duration: number;
	count: number;
}) {
	if (
		!Number.isSafeInteger(count) ||
		count < 1 ||
		count > limit ||
		!Number.isFinite(duration) ||
		duration <= 0 ||
		!Number.isFinite(time)
	) {
		throw Error("分割情報が不正です");
	}

	return Array.from({ length: count }, (_value, index) => ({
		time: time + duration * index,
		duration,
	}));
}

export function timeline(template: Element, end: number): Segment[] {
	const entries = Array.from(template.getElementsByTagNameNS("*", "S"));

	if (!entries.length) {
		const duration = Number(template.getAttribute("duration"));

		return repeat({ time: 0, duration, count: Math.ceil(end / duration) });
	}

	const segments: Segment[] = [];
	const cursor = { time: 0 };

	for (const [index, entry] of entries.entries()) {
		const time = Number(entry.getAttribute("t") ?? cursor.time);
		const duration = Number(entry.getAttribute("d"));
		const repeats = Number(entry.getAttribute("r"));
		const next = Number(entries[index + 1]?.getAttribute("t") ?? end);
		const count =
			repeats < 0 ? Math.ceil((next - time) / duration) : repeats + 1;

		if (segments.length + count > limit) {
			throw Error("セグメントが多すぎます");
		}

		for (const segment of repeat({ time, duration, count })) {
			segments.push(segment);
		}

		cursor.time = time + duration * count;
	}

	return segments;
}
