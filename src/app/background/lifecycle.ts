import type { Feature } from "@core/feature/define";

const running = new Map<string, undefined | (() => void)>();

export function updateBackground({ id, background }: Feature, active: boolean) {
	if (active) {
		if (background && !running.has(id)) {
			running.set(id, background());
		}

		return;
	}

	const cleanup = running.get(id);
	cleanup?.();
	running.delete(id);
}
