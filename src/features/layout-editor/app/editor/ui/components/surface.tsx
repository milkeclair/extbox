import ring from "@ui/components/feedback/progress.css" with { type: "text" };
import { createHost } from "@ui/layouts/overlay/host";
import peers from "@ui/layouts/overlay/peers.css" with { type: "text" };
import { Toolbar } from "@ui/layouts/toolbar/Toolbar";
import { createRef, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { toolbarPosition } from "../../../../storage/toolbarPosition";
import { guides } from "./guides";
import css from "./guides.css" with { type: "text" };

type Region =
	"tools" | "panel" | "outline" | "guides" | "preview" | "peers" | "status";
type Bounds = (
	boxes: DOMRect[],
) => Pick<DOMRect, "x" | "y" | "width" | "height">;

function mount(signal: AbortSignal) {
	const { host, shadow, styles } = createHost("layout-editor");
	const root = createRoot(shadow);
	const layer = createRef<HTMLDivElement>();
	const panel = createRef<HTMLDivElement>();
	const peer = createRef<HTMLDivElement>();

	const position = toolbarPosition(location.origin);
	const views: Partial<Record<Region, ReactNode>> = {};
	const style = <style>{styles + css + ring + peers}</style>;

	function render() {
		root.render(
			<>
				{style}
				<div id="layer" tabIndex={-1} ref={layer}>
					{views.outline}
					{views.guides}
					{views.preview}
				</div>
				<div id="peers" tabIndex={-1} ref={peer} hidden={views.peers == null}>
					{views.peers}
				</div>
				<Toolbar label="レイアウト編集" panel={panel} position={position}>
					{views.tools}
				</Toolbar>
				<div id="panel" ref={panel} hidden={views.panel == null}>
					{views.panel}
				</div>
				{views.status}
			</>,
		);
	}

	function display(region: Region, content: ReactNode) {
		if (!signal.aborted) {
			views[region] = content;
			render();
		}

		return () => !signal.aborted && views[region] === content;
	}

	// 呼び出し元がすぐにフォーカスとポインター操作を設定するため、初回だけ同期描画する。
	document.documentElement.append(host);
	flushSync(render);

	if (!layer.current || !panel.current || !peer.current) {
		root.unmount();
		host.remove();
		throw Error("編集画面を開けません");
	}

	signal.addEventListener("abort", () => root.unmount(), { once: true });

	return {
		host,
		display,
		layer: layer.current,
		panel: panel.current,
		peer: peer.current,
	};
}

export function surface(bounds: Bounds, signal: AbortSignal) {
	const { host, display, layer, panel, peer } = mount(signal);
	layer.focus({ preventScroll: true });

	function say(text: string, mode?: "silent") {
		display(
			"status",
			<div id="status" role="status" className={mode}>
				{text}
			</div>,
		);
	}

	const overlay = {
		layer,
		peer,
		bounds,
		guides: guides(layer, (content) => display("guides", content)),
	};

	return { host, overlay, panel, say, display };
}
export type Surface = ReturnType<typeof surface>;
