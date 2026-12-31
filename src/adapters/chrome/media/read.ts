import type { PageContext } from "@contracts/media";
import { rpc } from "./rpc";

export async function readPage(
	url: URL,
	context: PageContext,
): Promise<
	"moved" | { status: number; bytes?: Uint8Array<ArrayBuffer> } | undefined
> {
	return rpc({ op: "fetch", url: url.href, context }).catch(() => undefined);
}
