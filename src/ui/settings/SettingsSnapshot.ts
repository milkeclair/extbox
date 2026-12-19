import type { loadSettings } from "./loadSettings";

export type SettingsSnapshot = Awaited<ReturnType<typeof loadSettings>>;
