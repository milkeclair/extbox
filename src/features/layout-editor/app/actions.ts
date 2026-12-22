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
import { listPresets } from "./presets/manual/list";
import { writePresets } from "./presets/manual/save";
import { restorePreset } from "./presets/restore";
import type { Session } from "./start";

const selection = { choose, range, hoverSelection };
const storage = {
	capturePreset,
	listPresets,
	writePresets,
	restorePreset,
};

function edit(session: Session, hasMotion: boolean) {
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
			onClose: () => {
				session.requests.invalidate();
				session.phase = { kind: "viewing" };

				if (view.layout !== baseline) {
					session.preset = undefined;
				}
			},
			showPresets: (ui, apply) =>
				void presets({
					ui,
					layout: () => view.layout,
					apply,
					storage,
				}).catch(() => ui.say("配置を読み込めません")),
		},
	});
	session.phase = { kind: "editing", close };
}

export async function action(session: Session, name: string) {
	const { phase, view } = session;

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

	if (name === "edit" && phase.kind === "editing") {
		return phase.close(false);
	}

	if (name !== "edit") {
		return;
	}

	const valid = session.requests.request();
	const settings = await browser.storage.sync.get(layoutKeys.motion);
	const hasMotion = settings[layoutKeys.motion] !== false;

	if (valid()) {
		edit(session, hasMotion);
	}
}
