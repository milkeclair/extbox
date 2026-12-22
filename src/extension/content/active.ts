export async function activeTab() {
	const [tab] = await browser.tabs.query({ active: true, currentWindow: true });

	return tab;
}
