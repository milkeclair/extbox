import { expect, test } from "bun:test";
import { synchronize } from "./synchronize";

const header = 174;
const viewport = 997;
const distance = 9000;
const travel = 3000;

function createScroll() {
	const source = {
		clientHeight: viewport,
		scrollTop: 0,
		scrollTo({ top }: ScrollToOptions) {
			this.scrollTop = top ?? this.scrollTop;
		},
	};
	const frame = {
		clientHeight: viewport,
		scrollHeight: header + viewport + travel,
		scrollTop: 0,
	};
	const applied = new Map<string, string>();
	const bind = synchronize(frame, {
		origin: header,
		source,
		set: (name, value) => applied.set(name, value),
	});

	return {
		frame,
		source,
		applied,
		move: bind(travel + viewport, distance + viewport),
	};
}

test("内側の表示位置を保ち、ヘッダーを除いた距離をページに伝える", () => {
	const view = createScroll();
	const position = header + travel / 2;
	view.frame.scrollTop = position;
	view.move();

	expect(view.source.scrollTop).toBe(header + distance / 2);
	expect(view.frame.scrollTop).toBe(position);
	const origin = Number.parseFloat(view.applied.get("--eb-origin") ?? "");
	const offset = Number.parseFloat(view.applied.get("--eb-offset") ?? "");
	expect(-origin - position + offset).toBe(header - position);
});

test("ページ側から先頭と末尾に移動できる", () => {
	const view = createScroll();
	view.source.scrollTop = header + distance;
	view.move();
	expect(view.frame.scrollTop).toBe(header + travel);

	view.source.scrollTop = 0;
	view.move();
	expect(view.frame.scrollTop).toBe(0);
});
