export async function openStream(url: string) {
	const id = crypto.randomUUID();
	const key = `media:${id}`;
	await browser.storage.session.set({ [key]: { url } });

	try {
		await browser.tabs.create({
			url: browser.runtime.getURL(`media.html#${id}`),
		});
	} catch (error) {
		await browser.storage.session.remove(key);
		throw error;
	}
}
