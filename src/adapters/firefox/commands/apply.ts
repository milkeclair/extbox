import type { Commands } from "@contracts/commands";

export const apply: Commands["apply"] = async (
	bindings,
	api = browser.commands,
) => {
	if (!api || !bindings.length) {
		return;
	}

	const isMac = globalThis.navigator?.platform?.startsWith("Mac");
	const registered = await api.getAll();

	for (const { name, shortcut } of bindings) {
		const value = shortcut
			.map((key) => {
				if (key === "Primary") {
					return "Ctrl";
				}

				if (key === "Control") {
					return isMac ? "MacCtrl" : "Ctrl";
				}

				return key;
			})
			.join("+");

		if (
			value ===
			(registered.find((command) => command.name === name)?.shortcut ?? "")
		) {
			continue;
		}

		try {
			await api.update({ name, shortcut: value });
		} catch (error) {
			console.error(name, error);
		}
	}
};
