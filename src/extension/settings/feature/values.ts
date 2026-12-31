import { featureKey } from "./key";
export type Preferences = Record<
	string,
	boolean | string | number | readonly string[]
>;

interface ValueOptions<T extends Preferences> {
	id: string;
	defaults: T;
	saved: Preferences;
}

export function featureValues<T extends Preferences>({
	id,
	defaults,
	saved,
}: ValueOptions<T>): T {
	const values: Preferences = {};

	for (const [key, fallback] of Object.entries(defaults)) {
		values[key] = saved[featureKey(id, key)] ?? fallback;
	}

	return { ...defaults, ...values };
}
