import { containers } from "./containers";

// 以前の候補のうち、識別された親からの経路が同じものだけを扱う。
const anchor =
	/^[a-z][a-z0-9-]*(?:#[\w-]+|\[(?:data-[a-z-]+|role)="[\w-]+"\])$/;
const action = /:has\([a-z][a-z0-9-]*\[data-[a-z-]+="[\w-]+"\]\)$/;

function outerPath(candidate: string) {
	if (!action.test(candidate)) {
		return;
	}

	const path = candidate.replace(action, "");
	const [parent, ...steps] = path.split(" > ");
	const target = steps.at(-1);

	if (
		anchor.test(parent) &&
		target &&
		containers.has(target) &&
		steps.every((tag) => /^[a-z][a-z0-9-]*$/.test(tag))
	) {
		return path;
	}
}

export function containerPath(selector: string) {
	const paths = selector.split(",").map(outerPath);
	const [first] = paths;

	return first && paths.every((path) => path === first) ? first : undefined;
}
