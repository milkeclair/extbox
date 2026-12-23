import { listen } from "@extension/content/listen";
import { stopped } from "@extension/feature/stopped";
import { sitePattern } from "@extension/site/pattern";
import { layoutKeys } from "../../storage/storageKeys";

const { id, sites: siteKey } = layoutKeys;

interface LifetimeOptions {
	action: (name: string) => Promise<void>;
	stop: () => void;
	reset: () => void;
	signal: AbortSignal;
}

export function lifetime({ action, stop, reset, signal }: LifetimeOptions) {
	function changed(
		changes: Record<string, { newValue?: unknown }>,
		area: string,
	) {
		if (stopped(id, { area, changes })) {
			stop();

			return;
		}

		if (area === "local" && changes[siteKey]) {
			const sites = changes[siteKey].newValue;

			if (!Array.isArray(sites) || !sites.includes(sitePattern(location))) {
				reset();
			}
		}
	}
	listen({ id, action, signal });
	browser.storage.onChanged.addListener(changed);
	signal.addEventListener("abort", () => {
		browser.storage.onChanged.removeListener(changed);
	});
}
