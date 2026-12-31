import type { PageContext } from "@contracts/media";
export function pageManifest(
	_url: URL,
	_context?: PageContext,
): Promise<string | undefined> {
	return Promise.resolve(undefined);
}
