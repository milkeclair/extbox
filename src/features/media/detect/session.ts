import type { Observation } from "../diagnostics/reports";
import type { Media } from "./collect";

export type Hit = Pick<Media, "url" | "kind" | "bytes"> & {
	playback?: Observation & { failedOnly?: boolean };
	manifest?: string;
};

export interface Session {
	page: string;
	items: Hit[];
}

export const sessionKey = (id: number | "") => `media-watch:${id}`;
