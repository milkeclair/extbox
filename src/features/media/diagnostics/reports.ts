import type { headerFlags } from "./headers";

export interface Observation {
	status: number;
	time: number;
	headers?: ReturnType<typeof headerFlags>;
}

export interface Report {
	origin: string;
	fields: [string, string][];
	comparison?: { page?: Observation; extbox: Observation };
}

export const reports = new WeakMap<DOMException, Report>();
