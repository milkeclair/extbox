import type { Layout } from "../layout/render/canvas";
import type { Preset } from "../presets/snapshot/capture";
import type { presetSelection } from "../session/selection";
import type { Surface } from "./ui/components/surface";

export interface Callbacks {
	interrupt: () => void;
	selection: ReturnType<typeof presetSelection>;
	save?: (layout: Layout) => Promise<void>;
	onClose: () => void;
	showPresets: (
		ui: Surface,
		apply: (sources: Preset[], target: Preset) => boolean,
	) => void;
}
