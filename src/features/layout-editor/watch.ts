import type { Session } from "./content";

const restoreDelayMs = 180;

export function watch(session: Session, resolve: (session: Session) => void) {
	const { signal, view } = session;

	window.addEventListener(
		"resize",
		() => {
			clearTimeout(session.navigation.timer);
			session.navigation.timer = window.setTimeout(() => {
				if (session.presets.auto && !session.editor.close) {
					resolve(session);
				} else if (view.layout.size) {
					view.apply(view.layout);
				}
			}, restoreDelayMs);
		},
		{ signal },
	);
	document.addEventListener(
		"fullscreenchange",
		() => {
			if (document.fullscreenElement) {
				session.editor.close?.(false);
				session.editor.paused = view.layout;
				view.apply(new Map());
			} else if (session.editor.paused) {
				view.apply(session.editor.paused);
				session.editor.paused = undefined;
			}
		},
		{ signal },
	);
}
