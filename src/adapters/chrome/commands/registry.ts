import type { Binding } from "@contracts/commands";

const id = "extbox-commands";
const bindings = new Map<string, Binding>();
const ready = Promise.withResolvers<void>();

export const registry = { id, bindings, ready };
