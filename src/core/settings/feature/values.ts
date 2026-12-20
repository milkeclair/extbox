export type Preferences = Record<string, boolean | string | number>;

export function featureValues<T extends Preferences>(
	id: string,
	defaults: T,
	saved: Preferences,
): T {
	const values: Preferences = {};

	for (const [key, fallback] of Object.entries(defaults)) {
		values[key] = saved[`${id}.${key}`] ?? fallback;
	}

	return { ...defaults, ...values };
}
