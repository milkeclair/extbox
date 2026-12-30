import type { headerFlags } from "./headers";

export interface Capture {
	active: number;
	sent: PromiseWithResolvers<void>;
	ambiguous: boolean;
	observed: ReturnType<typeof headerFlags>[];
}

export const pending = new Map<string, Capture>();
