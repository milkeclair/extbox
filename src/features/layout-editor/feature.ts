import { dispatchPageAction } from "@extension/content/dispatch";
import { defineFeature } from "@extension/feature/define";

const send = (action: string) => dispatchPageAction("layout-editor", action);

export default defineFeature({
	info: {
		name: "レイアウト編集",
		description: "ページ内の配置とサイズを変更します。",
		keywords: ["配置", "チャット", "コメント", "入れ替え"],
	},
	settings: { motion: true },
	access: { onDemand: true, runAt: "document_start" },
	action: { title: "レイアウトを編集", command: true, run: () => send("edit") },
	commands: {
		next: { title: "次のレイアウト", run: () => send("next") },
		reset: { title: "元の配置に戻す", run: () => send("reset") },
		toggle: {
			title: "最後に選んだ領域を表示・非表示",
			run: () => send("toggle"),
		},
	},
});
