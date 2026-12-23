import { boxBounds } from "@web/geometry/bounds";
import { openEditor } from "../editor/open";
import { presets } from "../editor/presets";
import { drag } from "../layout/drag";
import { hoverSelection } from "../layout/hover";
import type { Layout } from "../layout/render/canvas";
import { choose } from "../layout/selection/choose";
import { range } from "../layout/selection/range";
import { saveLayout } from "../presets/automatic/save";
import { listPresets } from "../presets/manual/list";
import { writePresets } from "../presets/manual/save";
import { capturePreset, type Preset } from "../presets/snapshot/capture";
import { restorePreset } from "../presets/snapshot/restore";
import type { Session } from "./create";

const selection = { choose, range, hoverSelection };
const storage = {
	capturePreset,
	listPresets,
	writePresets,
	restorePreset,
};

function edit(session: Session) {
	const { view } = session;
	const selected = new WeakMap<Layout, Preset>();

	if (session.preset) {
		selected.set(view.layout, session.preset);
	}

	const close = openEditor({
		view,
		selection,
		placement: { drag, boxBounds },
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
					await saveLayout(
						selected.get(layout) ?? layout,
						() => session.phase === saving,
					);
				} finally {
					if (session.phase === saving) {
						session.phase = editing;
					}
				}
			},
			onClose: () => {
				session.requests.invalidate();
				session.phase = { kind: "viewing" };

				session.preset = selected.get(view.layout);
			},
			showPresets: (ui, apply) =>
				void presets({
					ui,
					layout: () => view.layout,
					apply,
					storage,
					remember: (layout, preset) => selected.set(layout, preset),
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
			await saveLayout(session.preset ?? view.layout);
		}

		return;
	}

	if (name === "edit" && phase.kind === "editing") {
		return phase.close(false);
	}

	if (name === "edit") {
		session.requests.invalidate();
		edit(session);
	}
}
