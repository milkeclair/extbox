export function listen({
	id,
	action,
	signal,
}: {
	id: string;
	action: (name: string) => Promise<void>;
	signal: AbortSignal;
}) {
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

	browser.runtime.onMessage.addListener(receive);
	signal.addEventListener("abort", () =>
		browser.runtime.onMessage.removeListener(receive),
	);
}
