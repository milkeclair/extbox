import { preserve } from "@web/structure/preserve";
import { styles } from "./styles";
import { synchronize } from "./synchronize";

function pixels(value: string) {
	return value.endsWith("px") ? Number.parseFloat(value) : 0;
}

function install(frame: HTMLElement) {
	const sheet = new CSSStyleSheet();
	const attr = `extbox-scroll-${String(Math.random()).slice(2)}`;
	const selector = `[${attr}]`;

	// ページが更新する一覧の高さはインラインに残し、表示用の高さだけを上書きする。
	sheet.replaceSync(`
 :has(> ${selector}:only-child)::after {
  content: "";
  display: block;
  flex: none;
  pointer-events: none;
  overflow-anchor: none;
  height: var(--eb-reserve);
 }
 ${selector} {
  position: sticky !important;
  top: 0 !important;
  height: var(--eb-height) !important;
  min-height: 0 !important;
  overflow: auto !important;
  scrollbar-width: none;
  scroll-behavior: auto !important;
  overflow-anchor: none !important;
 }
 ${selector} > :only-child {
  position: absolute !important;
  width: 100% !important;
  top: calc(0px - var(--eb-origin)) !important;
  min-height: 0 !important;
  height: calc(var(--eb-extent) + var(--eb-origin)) !important;
 }`);
	document.adoptedStyleSheets.push(sheet);
	frame.setAttribute(attr, "");

	return () => {
		frame.removeAttribute(attr);
		const sheets = document.adoptedStyleSheets;
		const index = sheets.indexOf(sheet);

		if (index >= 0) {
			sheets.splice(index, 1);
		}
	};
}

function space(frame: HTMLElement) {
	const parent = frame.parentElement;

	if (parent && parent.childElementCount === 1) {
		const style = styles(parent);

		return {
			set: (height: string) => style.set("--eb-reserve", height),
			restore: style.restore,
		};
	}

	const reserve = document.createElement("div");
	reserve.setAttribute("aria-hidden", "true");
	reserve.style.cssText =
		"flex:none;pointer-events:none;visibility:hidden;overflow-anchor:none";
	frame.after(reserve);

	return {
		set: (height: string) => reserve.style.setProperty("height", height),
		restore: () => reserve.remove(),
	};
}

function surface(
	root: HTMLElement,
	{ frame, source }: { frame: HTMLElement; source: Element },
) {
	const original = root.clientHeight;
	const style = styles(frame);
	const top =
		source === document.scrollingElement
			? 0
			: source.getBoundingClientRect().top;
	const origin = frame.getBoundingClientRect().top - top + source.scrollTop;

	const connect = synchronize(frame, { source, origin, set: style.set });
	const release = preserve(frame);
	const reserve = space(frame);

	style.set("--eb-offset", "0px");
	style.set("--eb-origin", "0px");

	function resize() {
		const size =
			Math.max(pixels(root.style.minHeight), pixels(root.style.height)) ||
			original;
		const viewport = source.clientHeight;
		style.set("--eb-height", `${viewport}px`);
		reserve.set(`${Math.max(0, size - viewport)}px`);

		return size;
	}

	resize();
	const remove = install(frame);

	function close() {
		remove();
		style.restore();
		reserve.restore();
		release();
	}

	return { frame, resize, close, connect };
}

export function port(root: HTMLElement, source: Element) {
	const frame = root.parentElement;

	// 他のコンテンツを巻き込まないよう、一覧だけを含む親に限定する。
	if (
		!frame ||
		frame === document.body ||
		frame === source ||
		frame.children.length !== 1 ||
		frame.getRootNode() !== document
	) {
		return;
	}

	const parent = frame.parentElement;

	if (
		!parent ||
		(getComputedStyle(parent).flexDirection === "row" &&
			getComputedStyle(parent).display === "flex")
	) {
		return;
	}

	return surface(root, { frame, source });
}
