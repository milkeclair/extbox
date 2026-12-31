import { readPosition } from "./readPosition";
import { layoutKeys } from "./storageKeys";

export function toolbarPosition(origin: string) {
	const key = `${layoutKeys.id}:toolbar:${origin}`;
	const storage = browser.storage.local;

	return {
		initial: storage
			.get(key)
			.then((saved) => readPosition(saved[key]))
			.catch(() => undefined),
		save(point: { x: number; y: number }) {
			void storage
				.set({ [key]: point })
				.catch(() => console.warn("編集バーの位置を保存できませんでした"));
		},
	};
}
