import { locator } from "@web/identification/locator";
import { peers } from "@web/similarity/peers";
import type { Layout } from "../../layout/render/canvas";

export function identify(layout: Layout, node: HTMLElement) {
	if (node.isConnected) {
		return locator(node);
	}

	// 再描画後の一覧に引き継げるのは繰り返し条件だけ。個別の位置や寸法は移さない。
	const { collection, ...other } = layout.get(node) ?? {};
	const widths = collection?.widths;
	const scope = widths?.[0]?.scope;

	if (
		collection?.grid ||
		!scope ||
		scope.page !== location.href ||
		Object.values(other).some((value) => value !== undefined) ||
		!widths?.every(
			(rule) =>
				rule.scope?.selector === scope.selector &&
				rule.scope.page === scope.page,
		)
	) {
		return;
	}

	const roots = document.querySelectorAll(scope.selector);
	const root = roots[0];

	if (
		roots.length === 1 &&
		root instanceof HTMLElement &&
		!layout.has(root) &&
		widths.every((rule) => peers(root, rule).length)
	) {
		return scope.selector;
	}
}
