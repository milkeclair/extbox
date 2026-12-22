import { createIcon } from "@ui/components/icons/icon";

export function toolIcon(
	button: HTMLButtonElement,
	{ label, icon }: { label: string; icon: string },
) {
	button.title = label;
	button.ariaLabel = label;
	button.replaceChildren(createIcon(icon));
}
