import type { PageShortcut } from "@core/commands/listenPageShortcut";
import type { addStyle } from "./addStyle";
import type { InsertOptions } from "./insert";
import type { observe } from "./observe";

interface ContentContext {
	insert: (options: InsertOptions) => () => void;
	observe: typeof observe;
	addStyle: typeof addStyle;
	onShortcut: (options: PageShortcut) => () => void;
	signal: AbortSignal;
}

type Setup = (context: ContentContext) => undefined | { cleanup: () => void };

export type ContentDefinition =
	{ css: string; setup?: Setup } | { css?: string; setup: Setup };

export function defineContent(definition: ContentDefinition) {
	return definition;
}
