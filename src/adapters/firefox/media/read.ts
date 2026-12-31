import type { PageContext } from "@contracts/media";

async function request(page: string, path: string) {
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
		bytes: response.ok ? await response.arrayBuffer() : undefined,
	};
}

export async function readPage(url: URL, context: PageContext) {
	const [frame] = await browser.scripting
		.executeScript({
			target: { tabId: context.tabId },
			func: request,
			args: [context.url, url.href],
		})
		.catch(() => []);

	return await frame?.result;
}
