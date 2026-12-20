import type { Session } from "./content";
import { openEditor } from "./editor/open";
import { presets } from "./preset/panel";
import { store } from "./preset/store";

function edit(session: Session, sync: boolean, motion: boolean) {
	const { view } = session;
	if (session.close) {
		return;
	}
	const baseline = view.layout;
	session.close = openEditor(
		view,
		motion,
		(last) => {
			session.close = undefined;
			if (view.layout !== baseline) {
				session.auto = undefined;
			}
			if (last) {
				session.last = last;
			}
		},
		(ui, apply) =>
			void presets(ui, () => view.layout, apply, sync).catch(() =>
				ui.say("配置を読み込めません"),
			),
	);
}

async function cycle(session: Session, sync: boolean, motion: boolean) {
	const { view, signal } = session;
	const list = store.applicable(await store.list(sync));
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
	view.apply(layout, motion);
}

export async function action(
	session: Session,
	name: string,
	syncKey: string,
	reset: () => void,
) {
	const { view, signal } = session;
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
		(await browser.storage.sync.get("layout-editor.motion"))[
			"layout-editor.motion"
		] !== false;
	if (signal.aborted) {
		return;
	}

	if (name === "edit") {
		edit(session, sync, motion);
	} else if (name === "next") {
		await cycle(session, sync, motion);
	} else if (name === "toggle" && session.last?.isConnected && !session.close) {
		const node = session.last;
		const previous = view.layout.get(node);
		view.apply(
			new Map(view.layout).set(node, {
				...previous,
				hidden: !previous?.hidden,
			}),
		);
	}
}
