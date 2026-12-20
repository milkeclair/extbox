export function validFeatureId(id: string) {
	return (
		/^[a-z][a-z0-9-]*$/.test(id) &&
		!["theme", "menus", "constructor"].includes(id)
	);
}
