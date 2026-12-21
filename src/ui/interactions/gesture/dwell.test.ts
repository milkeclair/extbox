import { expect, jest, test } from "bun:test";
import { dwell } from "./dwell";

const center = { x: 50, y: 50 };
const edge = { x: 2, y: 50 };
const delayMs = 1000;
const halfMs = delayMs / 2;

test("同じ領域で動いても1秒で発火し、中央から端へ移ると待ち直す", () => {
	jest.useFakeTimers();
	try {
		const wake = jest.fn();
		const timer = dwell(
			({ x }) => ({
				preview: x,
				contains: (point) => point.x === x,
			}),
			wake,
		);

		expect(timer.move(center)?.ready).toBe(false);
		jest.advanceTimersByTime(halfMs);
		timer.move(edge);
		jest.advanceTimersByTime(halfMs);
		expect(timer.move({ ...edge, y: 60 })?.ready).toBe(false);
		expect(wake).not.toHaveBeenCalled();
		jest.advanceTimersByTime(halfMs);
		expect(wake).toHaveBeenCalledTimes(1);
		expect(timer.move(edge)).toEqual({ preview: edge.x, ready: true });
		timer.move(center);
		timer.invalidate();
		jest.advanceTimersByTime(delayMs);
		expect(wake).toHaveBeenCalledTimes(1);
	} finally {
		jest.useRealTimers();
	}
});
