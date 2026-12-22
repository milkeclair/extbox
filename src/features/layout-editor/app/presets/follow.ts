import type { Session } from "../start";
import type { Preset } from "./capture";
import { presetId } from "./manual/identity";
import { restorePreset } from "./restore";

export function followPreset(session: Session, value: unknown) {
	const current = session.preset;

	if (
		session.phase.kind !== "viewing" ||
		!current ||
		current.local ||
		!Array.isArray(value)
	) {
		return;
	}

	const id = presetId(current);
	const latest: Preset | undefined = value.find(
		(item) => item && presetId(item) === id,
	);

	if (!id || !latest || JSON.stringify(latest) === JSON.stringify(current)) {
		return;
	}

	try {
		const layout = restorePreset(latest);

		if (layout && session.view.apply(layout)) {
			session.preset = latest;
		}
	} catch {
		// 同期先の要素を特定できなければ現在の配置を保つ。
	}
}
