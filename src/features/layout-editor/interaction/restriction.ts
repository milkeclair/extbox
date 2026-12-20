import type { Patch } from "../layout/canvas";

export function restriction(patch?: Patch, count = 0) {
	if (patch?.locked) {
		return "位置を固定中です。調整から解除できます";
	}

	if (patch?.column || patch?.inset || (patch?.docked && count !== 1)) {
		return "左右に配置したブロックを単独で選んで調整してください";
	}
}
