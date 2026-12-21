import type { Feature } from "@extension/feature/define";

const running = new Map<string, undefined | (() => void)>();

export function updateBackground(
	{ id, background }: Pick<Feature, "id" | "background">,
	isActive: boolean,
) {
	if (isActive) {
		if (background && !running.has(id)) {
			running.set(id, background());
		}

		return;
	}

	const cleanup = running.get(id);
	cleanup?.();
	running.delete(id);
}
