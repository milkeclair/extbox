export function saveSetting(key: string, value: boolean) {
	return browser.storage.sync.set({ [key]: value });
}
