const prefix = "@shortcut:";

export const shortcutKey = {
	of: (name: string) => prefix + name,
	matches: (key: string) => key.startsWith(prefix),
};
