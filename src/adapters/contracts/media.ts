export interface PageContext {
	tabId: number;
	url: string;
}
export type Capture = (
	add: (
		id: number,
		hit: { url: string; kind: "hls" | "dash"; manifest: string },
	) => void,
) => { enable: () => void; clear: () => void; forget: (id: number) => void };
export type StartTransfers = (
	listen: () => (isActive: boolean) => void,
) => (isActive: boolean) => void;

export interface PlaybackLists {
	url: string;
	manifest: string;
	lists?: ReadonlyMap<string, string>;
}
