import { keys } from "@extension/settings/schema/keys";

export function stopped(
	id: string,
	{
		area,
		changes,
	}: { area: string; changes: Record<string, { newValue?: unknown }> },
) {
	const disabled = changes[keys.disabled]?.newValue;

	return (
		(area === "local" && Array.isArray(disabled) && disabled.includes(id)) ||
		(area === "sync" && changes[id]?.newValue === false)
	);
}
