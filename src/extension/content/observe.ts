type ObserveOptions = {
	selector: string;
	onMatch: (element: Element) => undefined | (() => void);
};

export function observe({ selector, onMatch }: ObserveOptions) {
	const matched = new Map<Element, undefined | (() => void)>();

	function apply(element: Element) {
		if (
			!element.isConnected ||
			matched.has(element) ||
			element.hasAttribute("data-extbox")
		) {
			return;
		}

		matched.set(element, onMatch(element));
	}

	function remove(element: Element) {
		const cleanup = matched.get(element);
		matched.delete(element);
		try {
			cleanup?.();
		} catch (error) {
			// ほかの対象に紐づく後始末まで止めない。
			console.error(error);
		}
	}

	const observer = new MutationObserver((records) => {
		// 同じ更新で別の親に移った要素は作り直さない。
		if (records.some((record) => record.removedNodes.length)) {
			for (const element of matched.keys()) {
				if (!element.isConnected) {
					remove(element);
				}
			}
		}

		// 一覧への追記ごとにページ全体を検索し直さない。
		for (const record of records) {
			for (const node of record.addedNodes) {
				visit(node, { selector, apply });
			}
		}
	});

	function disconnect() {
		observer.disconnect();

		for (const element of matched.keys()) {
			remove(element);
		}
	}

	try {
		observer.observe(document, { childList: true, subtree: true });
		document.querySelectorAll(selector).forEach(apply);

		return disconnect;
	} catch (error) {
		disconnect();
		throw error;
	}
}

function visit(
	node: Node,
	{ selector, apply }: { selector: string; apply: (element: Element) => void },
) {
	if (!(node instanceof Element) || !node.isConnected) {
		return;
	}

	if (node.matches(selector)) {
		apply(node);
	}

	node.querySelectorAll(selector).forEach(apply);
}
