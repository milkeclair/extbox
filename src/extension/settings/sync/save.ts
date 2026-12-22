interface SaveSettingOptions {
	key: string;
	isEnabled: boolean;
}

export function saveSetting({ key, isEnabled }: SaveSettingOptions) {
	return browser.storage.sync.set({ [key]: isEnabled });
}
