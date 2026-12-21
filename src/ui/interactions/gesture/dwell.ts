const delayMs = 1000;
type Point = { x: number; y: number };

interface Zone<T> {
	contains: (point: Point) => boolean;
	preview: T;
}

interface Countdown<T> {
	zone: Zone<T>;
	timer: ReturnType<typeof setTimeout>;
	ready: boolean;
}

export function dwell<T>(
	resolve: (point: Point) => Zone<T> | undefined,
	wake: () => void,
) {
	const countdown: { current?: Countdown<T> } = {};

	function invalidate() {
		clearTimeout(countdown.current?.timer);
		countdown.current = undefined;
	}

	function move(point: Point) {
		if (!countdown.current?.zone.contains(point)) {
			invalidate();
			const zone = resolve(point);

			if (!zone) {
				return;
			}

			const current: Countdown<T> = {
				zone,
				ready: false,
				timer: setTimeout(() => {
					current.ready = true;
					wake();
				}, delayMs),
			};
			countdown.current = current;
		}

		const { zone, ready } = countdown.current;

		return { preview: zone.preview, ready };
	}

	return { move, invalidate };
}
