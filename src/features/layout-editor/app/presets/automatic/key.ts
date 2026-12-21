import { layoutKeys } from "../../../storageKeys";

export function key() {
	return `${layoutKeys.id}:last:${location.origin}${location.pathname}`;
}
