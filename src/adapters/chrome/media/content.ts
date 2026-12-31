const service = "extbox-page-read";
const marker = Symbol.for(service);

async function read(page: string, path: string) {
	if (location.href.split("#")[0] !== page) {
		return "moved";
	}

	const response = await fetch(path, {
		mode: "cors",
		credentials: "omit",
		redirect: "error",
		cache: "no-store",
	});

	return {
		status: response.status,
		bytes: response.ok
			? new Uint8Array(await response.arrayBuffer())
			: undefined,
	};
}

if (!Object.hasOwn(globalThis, marker)) {
	Object.defineProperty(globalThis, marker, { value: true });
	browser.runtime.onMessage.addListener((message, sender) => {
		if (
			sender.id === browser.runtime.id &&
			!sender.tab &&
			message?.service === service
		) {
			return read(message.page, message.url);
		}
	});
}
