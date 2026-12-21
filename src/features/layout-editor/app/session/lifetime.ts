import { keys } from "@core/settings/keys";
import { layoutKeys } from "../features/storageKeys";

const { id, sites: siteKey } = layoutKeys;

interface LifetimeOptions {
	action: (name: string) => Promise<void>;
	stop: () => void;
	reset: () => void;
	signal: AbortSignal;
}

export function lifetime({ action, stop, reset, signal }: LifetimeOptions) {
	function receive(message: unknown) {
		if (
			!message ||
			typeof message !== "object" ||
			!("id" in message) ||
			message.id !== id ||
			!("action" in message) ||
			typeof message.action !== "string"
		) {
			return;
		}

		return action(message.action).then(() => true);
	}

	function changed(
		changes: Record<string, { newValue?: unknown }>,
		area: string,
	) {
		const disabled = changes[keys.disabled]?.newValue;

		if (
			(area === "local" && Array.isArray(disabled) && disabled.includes(id)) ||
			(area === "sync" && changes[id]?.newValue === false)
		) {
			stop();

			return;
		}

		if (area === "local" && changes[siteKey]) {
			const sites = changes[siteKey].newValue;

			if (
				!Array.isArray(sites) ||
				!sites.includes(`${location.protocol}//${location.hostname}/*`)
			) {
				reset();
			}
		}
	}
	browser.runtime.onMessage.addListener(receive);
	browser.storage.onChanged.addListener(changed);
	signal.addEventListener("abort", () => {
		browser.runtime.onMessage.removeListener(receive);
		browser.storage.onChanged.removeListener(changed);
	});
}
