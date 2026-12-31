import type { PageContext } from "@contracts/media";

type Call =
	| { op: "tab"; id: number }
	| { op: "fetch"; context: PageContext; url: string }
	| { op: "download"; url: string; filename: string }
	| { op: "search" | "cancel" | "remove"; id: number };

export function rpc(message: Call) {
	return browser.runtime.sendMessage({ service: "media", ...message });
}
