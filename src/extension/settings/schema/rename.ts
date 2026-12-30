import type { Feature } from "@extension/feature/define";
import { keys } from "./keys";

type Values = Record<string, unknown>;

export function normalizeIds(
	features: Feature[],
	{ sync = {}, local = {} }: { sync?: Values; local?: Values },
) {
	for (const {
		id,
		info: { previousId },
	} of features) {
		if (!previousId) {
			continue;
		}

		if (Object.hasOwn(sync, previousId)) {
			if (!Object.hasOwn(sync, id)) {
				sync[id] = sync[previousId];
			}

			delete sync[previousId];
		}

		const order = sync[keys.order];
		const disabled = local[keys.disabled];

		if (typeof order === "string") {
			sync[keys.order] = order
				.split(",")
				.map((entry) => (entry === previousId ? id : entry))
				.join(",");
		}

		if (Array.isArray(disabled)) {
			local[keys.disabled] = disabled.map((entry) =>
				entry === previousId ? id : entry,
			);
		}
	}
}
