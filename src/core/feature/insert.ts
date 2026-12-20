import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "../../ui/styles/tokens.css";
import "../../ui/styles/reset.css";

export type InsertOptions = {
	target: Element;
	position: InsertPosition;
	content: ReactNode;
};

export function insert(
	id: string,
	{ target, position, content }: InsertOptions,
) {
	const host = document.createElement("div");
	host.dataset.extbox = id;
	host.style.display = "contents";
	const shadow = host.attachShadow({ mode: "closed" });

	// React が初回描画でスタイルシートを取り除かないよう描画先を分ける。
	const link = document.createElement("link");
	link.rel = "stylesheet";
	link.href = browser.runtime.getURL(`${id}.content.css`);
	const container = document.createElement("div");
	container.style.display = "contents";
	shadow.append(link, container);

	if (!target.insertAdjacentElement(position, host))
		throw Error("挿入先の親要素がありません");

	const root = createRoot(container);
	root.render(content);

	return () => {
		root.unmount();
		host.remove();
	};
}
