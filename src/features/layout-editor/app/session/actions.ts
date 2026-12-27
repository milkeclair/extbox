import { boxBounds } from "@web/geometry/bounds";
import { openEditor } from "../editor/open";
import { presets } from "../editor/presets";
import { drag } from "../layout/drag";
import { hoverSelection } from "../layout/hover";
import { choose } from "../layout/selection/choose";
import { range } from "../layout/selection/range";
import { saveLayout } from "../presets/automatic/save";
import { listPresets } from "../presets/manual/list";
import { writePresets } from "../presets/manual/save";
import { compose } from "../presets/snapshot/compose";
import { editLayout } from "../presets/snapshot/editLayout";
import { restorePreset } from "../presets/snapshot/restore";
import type { Session } from "./create";
import { presetSelection } from "./selection";

const selection = { choose, range, hoverSelection };
const storage = {
	listPresets,
	writePresets,
};

function edit(session: Session) {
	const { view } = session;
	const selected = presetSelection();

	if (session.preset) {
		const { sources, target } = session.preset;

		if (target !== sources.at(-1) && !view.apply(editLayout(sources, target))) {
			return;
		}

		selected.remember(view.layout, { presets: sources, target });
	}

	const close = openEditor({
		view,
		selection,
		placement: { drag, boxBounds },
		callbacks: {
			interrupt: session.requests.invalidate,
			selection: selected,
			save: async (layout) => {
				const editing = session.phase;

				if (editing.kind !== "editing") {
					return;
				}

				session.requests.invalidate();
				const saving = { kind: "saving" as const, close: editing.close };
				session.phase = saving;
				try {
					await selected.save(layout, () => session.phase === saving);
				} finally {
					if (session.phase === saving) {
						session.phase = editing;
					}
				}
			},
			onClose: () => {
				session.requests.invalidate();
				session.phase = { kind: "viewing" };

				const source = selected.source(view.layout);
				session.preset = source && compose(source.presets, source.target);

				if (session.preset) {
					view.apply(restorePreset(session.preset) ?? new Map());
				}
			},
			showPresets: (ui, apply) =>
				void presets({
					ui,
					layout: () => view.layout,
					pending: () => selected.source(view.layout),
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
			await saveLayout(session.preset?.target ?? view.layout);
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
