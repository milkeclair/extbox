import type { Media } from "./collect";

export type Hit = Pick<Media, "url" | "kind" | "bytes"> & {
	invalidate?: boolean;
	manifest?: string;
};

export interface Session {
	page: string;
	items: Hit[];
}

export const sessionKey = (id: number | "") => `media-downloader:watch:${id}`;
