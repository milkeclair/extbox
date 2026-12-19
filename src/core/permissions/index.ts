import { features } from "../../registry";
import type { Feature } from "../feature/defineFeature";
import type { Preferences } from "../storage/sync";
export function required(f: Feature) {
	return { origins: f.matches ?? [], permissions: f.permissions ?? [] };
}
export async function allowed(f: Feature) {
	return (
		!(f.matches?.length || f.permissions?.length) ||
		browser.permissions.contains(required(f))
	);
}
export async function release(f: Feature, state: Preferences) {
	const others = features.filter(
		(other) => other.id !== f.id && state[other.id],
	);
	const origins =
		f.matches?.filter((p) => !others.some((o) => o.matches?.includes(p))) ?? [];
	const permissions =
		f.permissions?.filter(
			(p) => !others.some((o) => o.permissions?.includes(p)),
		) ?? [];
	if (origins.length || permissions.length)
		await browser.permissions.remove({ origins, permissions });
}
