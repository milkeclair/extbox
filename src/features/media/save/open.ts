export async function openStream(url: string, tabId?: number) {
	const id = crypto.randomUUID();
	const key = `media:${id}`;
	await browser.storage.session.set({ [key]: { url, tabId } });

	try {
		await browser.tabs.create({
			url: browser.runtime.getURL(`media.html#${id}`),
		});
	} catch (error) {
		await browser.storage.session.remove(key);
		throw error;
	}
}
