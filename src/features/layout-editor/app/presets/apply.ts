import type { Session } from "../session/create";
import { saveLayout } from "./automatic/save";
import type { Preset } from "./snapshot/capture";
import { compose } from "./snapshot/compose";
import { restorePreset } from "./snapshot/restore";

export async function applyPreset(
	session: Session,
	{ preset, sources }: { preset: Preset; sources: Preset[] },
) {
	const active = compose(sources, preset);
	const layout = active && restorePreset(active);

	if (!layout) {
		return "一致する領域が見つかりません";
	}

	if (!session.view.apply(layout, { shouldAnimate: true })) {
		return "現在の画面に配置が収まりません";
	}

	session.preset = active;
	await saveLayout(preset, () => session.preset === active);
}
