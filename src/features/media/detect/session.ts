import type { Media } from "./collect";

export type Hit = Pick<Media, "url" | "kind" | "bytes">;

export interface Session {
	page: string;
	items: Hit[];
}

export const sessionKey = (id: number | "") => `media-watch:${id}`;
