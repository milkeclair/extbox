import { openEditor } from "../editor/open";
import { presets } from "../editor/presets";
import type { Layout } from "../features/arrangement/canvas";
import { saveLayout } from "../features/presets/automatic/save";
import { matchingPresets } from "../features/presets/manual/applicable";
import { listPresets } from "../features/presets/manual/list";
import { restorePreset } from "../features/presets/restore";
import { layoutKeys } from "../features/storageKeys";
import type { Session } from "./start";

interface EditOptions {
	session: Session;
	isSynced: boolean;
	hasMotion: boolean;
}

function edit({ session, isSynced, hasMotion }: EditOptions) {
	const { view } = session;

	if (session.editor.close) {
		return;
	}

	const baseline = view.layout;
	session.editor.close = openEditor({
		view,
		hasMotion,
		save: saveLayout,
		onClose: (last) => {
			session.editor.close = undefined;

			if (view.layout !== baseline) {
				session.presets.auto = undefined;
			}

			if (last) {
				session.editor.last = last;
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
	const list = matchingPresets(await listPresets(isSynced));

	if (!list.length) {
		return;
	}

	const index = (session.presets.index + 1) % list.length;
	const layout = restorePreset(list[index]);

	if (!layout || signal.aborted) {
		return;
	}

	session.editor.close?.(false);
	session.presets.index = index;
	session.presets.auto = list[index];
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
		return remember(session.view.layout, Boolean(session.editor.close));
	}

	session.presets.generation++;

	if (name === "reset") {
		reset();

		return;
	}

	if (document.fullscreenElement) {
		return;
	}

	if (name === "edit" && session.editor.close) {
		session.editor.close(false);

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
	} else if (
		name === "toggle" &&
		session.editor.last?.isConnected &&
		!session.editor.close
	) {
		toggle(session.view, session.editor.last);
	}
}

function toggle(view: Session["view"], node: HTMLElement) {
	const previous = view.layout.get(node);
	view.apply(
		new Map(view.layout).set(node, {
			...previous,
			hidden: !previous?.hidden,
		}),
	);
}

async function remember(layout: Layout, isEditing: boolean) {
	if (!isEditing && layout.size) {
		await saveLayout(layout);
	}
}
