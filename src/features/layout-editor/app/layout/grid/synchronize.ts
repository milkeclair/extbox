import type { SetStyle } from "./styles";

interface Axis {
	origin: number;
	prefix: number;
	distance: number;
	travel: number;
}

// 一覧の手前は等倍にし、一覧に入ってから元のリストの距離に換算する。
function project(offset: number, { origin, prefix, distance, travel }: Axis) {
	const progress = travel > 0 ? Math.min(1, (offset - prefix) / travel) : 0;

	if (offset < prefix) {
		return origin - (prefix - offset);
	}

	return origin + distance * progress;
}

type Frame = Pick<HTMLElement, "clientHeight" | "scrollHeight" | "scrollTop">;

interface Binding {
	origin: number;
	source: {
		clientHeight: number;
		scrollTop: number;
		scrollTo(options: ScrollToOptions): void;
	};
	set: SetStyle;
}

function track(frame: Frame, { source, set, origin }: Binding) {
	const prefix = Math.max(0, Math.min(source.clientHeight, origin));
	const sync = { outer: source.scrollTop, inner: 0, ready: false };

	// 原点とカードを相殺し、スクロール中に見える移動はブラウザに任せる。
	function shift() {
		sync.inner = frame.scrollTop;
		sync.outer = source.scrollTop;
		const hidden = Math.max(0, sync.outer - origin) - sync.inner;
		const before = Math.min(prefix, Math.max(0, origin - sync.outer));
		set("--eb-origin", `${hidden}px`);
		set("--eb-offset", `${hidden + prefix - before}px`);
	}

	return { sync, shift, origin, prefix };
}

export function synchronize(frame: Frame, binding: Binding) {
	const { source, set } = binding;
	const { sync, shift, origin, prefix } = track(frame, binding);

	return (extent: number, size: number) => {
		set("--eb-extent", `${Math.ceil(extent) + prefix}px`);
		const travel = Math.max(
			0,
			frame.scrollHeight - frame.clientHeight - prefix,
		);
		const distance = Math.max(0, size - source.clientHeight);

		function follow() {
			frame.scrollTop = project(source.scrollTop, {
				origin: prefix,
				prefix: origin,
				distance: travel,
				travel: distance,
			});
			shift();
		}

		if (!sync.ready) {
			follow();
			sync.ready = true;
		}

		return () => {
			if (frame.scrollTop !== sync.inner) {
				const top = project(frame.scrollTop, {
					origin,
					prefix,
					travel,
					distance,
				});
				source.scrollTo({ top, behavior: "instant" });
				shift();
			} else if (source.scrollTop !== sync.outer) {
				follow();
			}
		};
	};
}
