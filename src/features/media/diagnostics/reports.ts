export interface Report {
	origin: string;
	fields: [string, string][];
}

export const reports = new WeakMap<DOMException, Report>();
