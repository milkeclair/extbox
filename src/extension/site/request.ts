import { pendingKey } from "./pendingKey";
export interface SiteRequest {
	id: string;
	pattern: string;
	tabId: number;
	action: string;
}

export async function requestSite(request: SiteRequest) {
	const key = pendingKey(request.pattern);
	// await を挟むと Firefox がクリックによる許可要求として扱えなくなる。
	const pending = browser.storage.session.set({
		[key]: { ...request, created: Date.now() },
	});

	const granted = await browser.permissions
		.request({ origins: [request.pattern] })
		.catch(async (error: unknown) => {
			await pending;
			await browser.storage.session.remove(key);
			throw error;
		});

	await pending;

	if (!granted) {
		await browser.storage.session.remove(key);
	}
}
