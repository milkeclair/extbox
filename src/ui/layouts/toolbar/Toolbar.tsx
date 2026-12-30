import { IconButton } from "@ui/components/actions/IconButton";
import { GripIcon } from "@ui/components/icons/Grip";
import { attachGrip } from "@ui/interactions/pointer/grip";
import { type ReactNode, type RefObject, useLayoutEffect, useRef } from "react";

export function Toolbar({
	label,
	children,
	panel,
}: {
	label: string;
	children: ReactNode;
	panel: RefObject<HTMLDivElement | null>;
}) {
	const toolbarRef = useRef<HTMLDivElement>(null);
	const gripRef = useRef<HTMLButtonElement>(null);

	useLayoutEffect(() => {
		const toolbar = toolbarRef.current;
		const grip = gripRef.current;

		if (!toolbar || !grip) {
			return;
		}

		const controller = new AbortController();
		const fit = attachGrip({ toolbar, grip, signal: controller.signal });
		const resize = new ResizeObserver(() => {
			fit();
			panel.current?.style.setProperty(
				"--bar-height",
				`${toolbar.offsetHeight}px`,
			);
		});
		resize.observe(toolbar);

		return () => {
			resize.disconnect();
			controller.abort();
		};
	}, [panel]);

	return (
		<div id="bar" role="toolbar" aria-label={label} ref={toolbarRef}>
			<IconButton
				id="grip"
				ref={gripRef}
				label="編集バーを移動"
				icon={GripIcon}
			/>
			<div id="tools">{children}</div>
		</div>
	);
}
