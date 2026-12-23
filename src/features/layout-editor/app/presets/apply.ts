import type { Session } from "../session/create";
import { saveLayout } from "./automatic/save";
import type { Preset } from "./snapshot/capture";
import { restorePreset } from "./snapshot/restore";

export async function applyPreset(session: Session, preset: Preset) {
	const layout = restorePreset(preset);

	if (!layout) {
		return "一致する領域が見つかりません";
	}

	if (!session.view.apply(layout, { shouldAnimate: true })) {
		return "現在の画面に配置が収まりません";
	}

	session.preset = preset;
	await saveLayout(preset, () => session.preset === preset);
}
