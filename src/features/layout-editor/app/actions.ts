import { boxBounds } from "@web/geometry/bounds";
import { layoutKeys } from "../storageKeys";
import { openEditor } from "./editor/open";
import { presets } from "./editor/presets";
import { drag } from "./layout/drag";
import { hoverSelection } from "./layout/hover";
import { choose } from "./layout/selection/choose";
import { range } from "./layout/selection/range";
import { saveLayout } from "./presets/automatic/save";
import { capturePreset } from "./presets/capture";
import { matchingPresets } from "./presets/manual/applicable";
import { listPresets } from "./presets/manual/list";
import { writePresets } from "./presets/manual/save";
import { restorePreset } from "./presets/restore";
import type { Session } from "./start";

const selection = { choose, range, hoverSelection };
const storage = {
	capturePreset,
	matchingPresets,
	listPresets,
	writePresets,
	restorePreset,
};

type Preferences = Awaited<ReturnType<typeof preferences>>;

async function preferences() {
	const syncKey = layoutKeys.sync(location.origin);
	const [local, sync] = await Promise.all([
		browser.storage.local.get(syncKey),
		browser.storage.sync.get(layoutKeys.motion),
	]);

	return {
		isSynced: local[syncKey] === true,
		hasMotion: sync[layoutKeys.motion] !== false,
	};
}

function edit(session: Session, { isSynced, hasMotion }: Preferences) {
	const { view } = session;
	const baseline = view.layout;
	const close = openEditor({
		view,
		selection,
		placement: { drag, boxBounds, hasMotion },
		callbacks: {
			interrupt: session.requests.invalidate,
			save: async (layout) => {
				const editing = session.phase;

				if (editing.kind !== "editing") {
					return;
				}

				session.requests.invalidate();
				const saving = { kind: "saving" as const, close: editing.close };
				session.phase = saving;
				try {
					await saveLayout(layout, () => session.phase === saving);
				} finally {
					if (session.phase === saving) {
						session.phase = editing;
					}
				}
			},
			onClose: (last) => {
				session.requests.invalidate();
				session.phase = { kind: "viewing" };

				if (view.layout !== baseline) {
					session.preset = undefined;
				}

				if (last) {
					session.last = last;
				}
			},
			showPresets: (ui, apply) =>
				void presets({
					ui,
					layout: () => view.layout,
					apply,
					isSynced,
					storage,
				}).catch(() => ui.say("配置を読み込めません")),
		},
	});
	session.phase = { kind: "editing", close };
}

async function cycle(options: {
	session: Session;
	valid: () => boolean;
	settings: Preferences;
}) {
	const { session, valid, settings } = options;
	const all = await listPresets(settings.isSynced);

	if (!valid()) {
		return;
	}

	const list = matchingPresets(all);
	const index = list.findIndex((item) => item.name === session.preset?.name);
	const preset = list[(index + 1) % list.length];

	if (!preset) {
		return;
	}

	const layout = restorePreset(preset);

	if (!layout) {
		return;
	}

	const editing = session.phase;

	if (!session.view.apply(layout, { shouldAnimate: settings.hasMotion })) {
		return;
	}

	if (editing.kind === "editing") {
		editing.close(false);
	}

	session.preset = preset;
}

function toggle(session: Pick<Session, "view" | "preset">, node: HTMLElement) {
	const { view } = session;
	const previous = view.layout.get(node);
	const next = new Map(view.layout).set(node, {
		...previous,
		hidden: !previous?.hidden,
	});

	if (view.apply(next)) {
		session.preset = undefined;
	}
}

export async function action(session: Session, name: string) {
	const { phase, view, last } = session;

	if (phase.kind === "saving" || phase.kind === "stopped") {
		return;
	}

	if (name === "reset") {
		return session.requests.reset();
	}

	if (phase.kind === "fullscreen") {
		return;
	}

	if (name === "remember") {
		if (phase.kind === "viewing" && view.layout.size) {
			await saveLayout(view.layout);
		}

		return;
	}

	if (name === "toggle" && phase.kind === "viewing" && last?.isConnected) {
		session.requests.invalidate();

		return toggle(session, last);
	}

	if (name === "edit" && phase.kind === "editing") {
		return phase.close(false);
	}

	if (name !== "edit" && name !== "next") {
		return;
	}

	return run(session, name);
}

async function run(session: Session, name: "edit" | "next") {
	const valid = session.requests.request();
	const settings = await preferences();

	if (!valid()) {
		return;
	}

	if (name === "edit") {
		return edit(session, settings);
	}

	await cycle({ session, valid, settings });
}
