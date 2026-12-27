import { resolve } from "../identification/resolve";
import type { Address } from "./address";
import { matchShape } from "./matchShape";

export function match(address: Address, canUseContainer = false) {
	const exact = resolve(address.selector, canUseContainer);

	if (!address.shape) {
		return exact;
	}

	// 階層が増えると以前のセレクターが別の枠にも一致する。
	const found = matchShape(address.shape);

	if (
		exact &&
		found &&
		exact !== found &&
		!exact.contains(found) &&
		!found.contains(exact)
	) {
		return;
	}

	if (
		found instanceof HTMLElement &&
		document.body.contains(found) &&
		found !== document.body
	) {
		return found;
	}
}
