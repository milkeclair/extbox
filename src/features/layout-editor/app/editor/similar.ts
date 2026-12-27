import { similarIcon } from "@ui/components/icons/similar";
import { peerFrames } from "@ui/layouts/overlay/peers";
import { locator } from "@web/identification/locator";
import { scroll } from "@web/scroll/forward";
import { bindScroll } from "@web/scroll/listen";
import { findSimilar } from "@web/similarity/find";
import { peers } from "@web/similarity/peers";
import type { canvas, Layout } from "../layout/render/canvas";
import { changeWidth } from "../layout/similarity/change";
import { bindDrag, type Drag } from "./input/bindDrag";
import { bindWheel } from "./input/wheel";
import type { Surface } from "./ui/components/surface";

interface Options {
	editor: {
		ui: Surface;
		items: HTMLElement[];
		view: ReturnType<typeof canvas>;
	};
	commit: (layout: Layout) => void;
	signal: AbortSignal;
}

type Group = NonNullable<ReturnType<typeof findSimilar>>;

export function similarTool(options: Options) {
	const {
		editor: { ui, items },
		signal,
	} = options;
	const active: { controller?: AbortController } = {};
	const button = ui.button({
		label: "類似要素の幅を揃える",
		icon: similarIcon,
		action: toggle,
	});
	button.ariaPressed = "false";

	function close() {
		active.controller?.abort();
		active.controller = undefined;
		button.ariaPressed = "false";
		delete ui.host.dataset.similar;
		ui.say("");
	}

	function toggle() {
		if (active.controller) {
			return close();
		}

		const group = items.length === 1 && findSimilar(items[0]);

		if (!group) {
			return ui.say("同じ一覧の中で繰り返される要素を1つ選択してください");
		}

		const controller = new AbortController();
		active.controller = controller;
		ui.host.dataset.similar = "true";
		button.ariaPressed = "true";
		start({ ...options, signal: controller.signal }, { ...group, close });
	}

	button.parentElement?.addEventListener(
		"click",
		(event) => {
			if (
				active.controller &&
				event.target instanceof Node &&
				!button.contains(event.target)
			) {
				close();
			}
		},
		{ signal, capture: true },
	);
	signal.addEventListener("abort", close);

	return button;
}

function start(options: Options, group: Group & { close: () => void }) {
	const {
		editor: { ui, view },
		signal,
		commit,
	} = options;
	const { root, selector, close } = group;
	const { surface, hit, draw, remove } = peerFrames(ui.overlay.layer);

	bindWheel(surface, { scroll: (event) => scroll(event, ui.host) });

	const anchor = locator(root);
	const scope = anchor ? { selector: anchor, page: location.href } : undefined;
	const saved = view.layout
		.get(root)
		?.collection?.widths?.find((item) => item.selector === selector);
	const excluded = new Set(saved?.excluded);
	const gesture: { drag?: Drag; width?: number } = { width: saved?.width };

	function refresh() {
		const items = peers(root, group);
		draw(items, excluded);
		const count = items.filter((node) => !excluded.has(node)).length;
		ui.say(gesture.width ? `${count}件（幅${gesture.width}px）` : `${count}件`);
	}

	function change(width: number) {
		gesture.width = width;

		return changeWidth(view.layout, {
			root,
			rule: {
				selector,
				structure: group.structure,
				scope,
				width,
				excluded: new Set(excluded),
			},
		});
	}

	const input = bindDrag(
		{ surface, hit, close, refresh },
		{ view, commit, gesture, change, excluded },
	);

	const observer = new MutationObserver(refresh);
	observer.observe(root, { childList: true, subtree: true });
	bindScroll(signal, refresh);
	window.addEventListener("resize", refresh, { signal });
	window.addEventListener("blur", () => input.end(true), { signal });
	surface.onkeydown = similarKeys(input, close);
	signal.addEventListener("abort", () => {
		observer.disconnect();
		input.end(true);
		remove();
		ui.overlay.layer.focus({ preventScroll: true });
	});
	refresh();
}

function similarKeys(
	input: Pick<ReturnType<typeof bindDrag>, "end">,
	close: () => void,
) {
	return (event: KeyboardEvent) => {
		if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
			close();

			return;
		}

		if (event.key === "Escape") {
			event.stopPropagation();

			if (!input.end(true)) {
				close();
			}
		}
	};
}
