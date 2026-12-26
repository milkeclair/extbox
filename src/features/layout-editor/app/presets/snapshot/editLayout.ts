import type { Preset } from "./capture";
import { compose } from "./compose";
import { restorePreset } from "./restore";

export function editLayout(sources: Preset[], target: Preset) {
	// 個別の上書きを共通の変更として保存しないよう、編集先までを描画する。
	const preview = compose(sources.slice(0, sources.indexOf(target) + 1));

	return (preview && restorePreset(preview)) ?? new Map();
}
