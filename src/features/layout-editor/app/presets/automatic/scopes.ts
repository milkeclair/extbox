import { layoutKeys } from "../../../storage/storageKeys";

export interface Selection {
	selection: string;
	pattern: string;
	revision: number;
}

export function scopeKey() {
	return `${layoutKeys.id}:scopes:${location.origin}`;
}
