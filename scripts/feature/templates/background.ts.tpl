export function background() {
	return (isActive: boolean) => {
		console.info("{{id}}", isActive);
	};
}
