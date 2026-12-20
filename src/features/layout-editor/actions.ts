import type { Session } from "./content";
import { openEditor } from "./editor/open";
import { layoutKeys } from "./keys";
import { automatic } from "./preset/automatic";
import { presets } from "./preset/panel";
import { store } from "./preset/store";

interface EditOptions {
	session: Session;
	isSynced: boolean;
	hasMotion: boolean;
}

function edit({ session, isSynced, hasMotion }: EditOptions) {
	const { view } = session;

	if (session.close) {
		return;
	}

	const baseline = view.layout;
	session.close = openEditor({
		view,
		hasMotion,
		save: automatic.save,
		onClose: (last) => {
			session.close = undefined;

			if (view.layout !== baseline) {
				session.auto = undefined;
			}

			if (last) {
				session.last = last;
			}
		},
		showPresets: (ui, apply) =>
			void presets({ ui, layout: () => view.layout, apply, isSynced }).catch(
				() => ui.say("配置を読み込めません"),
			),
	});
}

async function cycle({ session, isSynced, hasMotion }: EditOptions) {
	const { view, signal } = session;
	const list = store.applicable(await store.list(isSynced));

	if (!list.length) {
		return;
	}

	const index = (session.index + 1) % list.length;
	const layout = store.restore(list[index]);

	if (!layout || signal.aborted) {
		return;
	}

	session.close?.(false);
	session.index = index;
	session.auto = list[index];
	view.apply(layout, { shouldAnimate: hasMotion });
}

interface ActionOptions {
	session: Session;
	name: string;
	syncKey: string;
	reset: () => void;
}

export async function action({ session, name, syncKey, reset }: ActionOptions) {
	if (name === "remember") {
		return remember(session);
	}

	session.generation++;

	if (name === "reset") {
		reset();

		return;
	}

	if (document.fullscreenElement) {
		return;
	}

	if (name === "edit" && session.close) {
		session.close(false);

		return;
	}

	const local = await browser.storage.local.get(syncKey);
	const sync = local[syncKey] === true;
	const motion =
		(await browser.storage.sync.get(layoutKeys.motion))[layoutKeys.motion] !==
		false;

	if (session.signal.aborted) {
		return;
	}

	if (name === "edit") {
		edit({ session, isSynced: sync, hasMotion: motion });
	} else if (name === "next") {
		await cycle({ session, isSynced: sync, hasMotion: motion });
	} else if (name === "toggle" && session.last?.isConnected && !session.close) {
		toggle(session, session.last);
	}
}

function toggle({ view }: Session, node: HTMLElement) {
	const previous = view.layout.get(node);
	view.apply(
		new Map(view.layout).set(node, {
			...previous,
			hidden: !previous?.hidden,
		}),
	);
}

async function remember({ close, view }: Session) {
	if (!close && view.layout.size) {
		await automatic.save(view.layout);
	}
}
