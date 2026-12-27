import { boundary } from "./boundary";
import { original } from "./original";

// 編集による非表示や位置変更をページ自身の構造と混同しない。
export function preserve(node: Element) {
	const saved = original.get(node);
	original.set(node, boundary(node));

	return () => {
		if (saved === undefined) {
			original.delete(node);
		} else {
			original.set(node, saved);
		}
	};
}
