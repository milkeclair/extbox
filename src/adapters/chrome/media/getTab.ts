import { rpc } from "./rpc";

export async function getTab(id: number): Promise<browser.tabs.Tab> {
	return rpc({ op: "tab", id });
}
