import type { Session } from "../start";
import { saveLayout } from "./automatic/save";
import type { Preset } from "./capture";
import { restorePreset } from "./restore";

export async function applyPreset(
	session: Session,
	{ preset, hasMotion }: { preset: Preset; hasMotion: boolean },
) {
	const layout = restorePreset(preset);

	if (!layout) {
		return "一致する領域が見つかりません";
	}

	if (!session.view.apply(layout, { shouldAnimate: hasMotion })) {
		return "現在の画面に配置が収まりません";
	}

	session.preset = preset;
	await saveLayout(preset, () => session.preset === preset);
}
