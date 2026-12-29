import type { Media } from "./collect";

export interface Session {
	tabId: number;
	origin: string;
	created: number;
	items?: Media[];
}

const prefix = "media-watch:";
export const sessionKey = (id: number | "") => `${prefix}${id}`;
