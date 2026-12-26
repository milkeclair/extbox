import { pathPart } from "./pathPart";
import { stable } from "./stable";

const minLetters = 3;
const namePattern = /^[\p{L}\p{M} _-]+$/u;

function fragment(value: string, pathname: string) {
	if (
		value.trim().length >= minLetters &&
		namePattern.test(value) &&
		stable(value, pathname)
	) {
		return value;
	}
}

export function labelFrame(label: string, pathname = location.pathname) {
	const text = label.normalize("NFKC").toLowerCase();

	if (text.length !== label.length) {
		return;
	}

	for (const part of pathname.split("/").map(pathPart)) {
		const index = text.indexOf(part);

		if (part.length < minLetters || index < 0) {
			continue;
		}

		const before = fragment(label.slice(0, index), pathname);
		const after = fragment(label.slice(index + part.length), pathname);

		if (before || after) {
			return (
				(before ? `[aria-label^="${before}"]` : "") +
				(after ? `[aria-label$="${after}"]` : "")
			);
		}
	}
}
