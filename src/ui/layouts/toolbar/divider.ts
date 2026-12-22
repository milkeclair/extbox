export function divider(after: HTMLButtonElement) {
	const line = document.createElement("span");
	line.className = "divider";
	after.after(line);
}
