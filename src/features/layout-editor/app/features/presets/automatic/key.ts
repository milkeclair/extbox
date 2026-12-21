import { layoutKeys } from "../../keys";

export function key() {
	return `${layoutKeys.id}:last:${location.origin}${location.pathname}`;
}
