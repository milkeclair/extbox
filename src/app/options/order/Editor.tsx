import type { RunTask } from "@app/settings/useSettings";
import type { Feature } from "@extension/feature/define";
import { keys } from "@extension/settings/schema/keys";
import { Button } from "@ui/components/actions/Button";
import { IconButton } from "@ui/components/actions/IconButton";
import { ArrowDownIcon } from "@ui/components/icons/ArrowDown";
import { ArrowUpIcon } from "@ui/components/icons/ArrowUp";
import { GripIcon } from "@ui/components/icons/Grip";
import { useState } from "react";
import styles from "./Editor.module.css";
import { move } from "./move";

interface Drag {
	from: number;
	to: number;
}

function useOrder(initial: Feature[]) {
	const [items, setItems] = useState(initial);
	const [drag, setDrag] = useState<Drag>();

	function place(from: number, to: number) {
		setItems((current) => move(current, { from, to }));
		setDrag(undefined);
	}

	function indicator(index: number) {
		if (!drag || drag.to !== index || drag.from === index) {
			return;
		}

		return drag.from > index ? styles.before : styles.after;
	}

	return { items, drag, setDrag, place, indicator };
}

export function OrderEditor({
	initial,
	close,
	run,
}: {
	initial: Feature[];
	close: () => void;
	run: RunTask;
}) {
	const { items, drag, setDrag, place, indicator } = useOrder(initial);
	const [saving, setSaving] = useState(false);

	async function save() {
		setSaving(true);
		try {
			const ids = items.map((item) => item.id);
			await browser.storage.sync.set({ [keys.order]: ids.join(",") });
			close();
		} finally {
			setSaving(false);
		}
	}

	return (
		<section
			className={styles.editor}
			aria-label="機能の並べ替え"
			inert={saving}
		>
			<div className={styles.tools}>
				<h2>並べ替え</h2>
				<Button onClick={close}>キャンセル</Button>
				<Button onClick={() => run(save())}>保存</Button>
			</div>
			<ol className={styles.list}>
				{items.map(({ id, info }, index) => (
					<li
						key={id}
						draggable
						className={indicator(index)}
						onDragStart={(event) => {
							event.dataTransfer.effectAllowed = "move";
							event.dataTransfer.setData("text/plain", id);
							setDrag({ from: index, to: index });
						}}
						onDragOver={(event) => {
							if (drag) {
								event.preventDefault();

								if (drag.to !== index) {
									setDrag({ ...drag, to: index });
								}
							}
						}}
						onDrop={(event) => {
							event.preventDefault();

							if (drag) {
								place(drag.from, index);
							}
						}}
						onDragEnd={() => setDrag(undefined)}
					>
						<GripIcon className={styles.grip} />
						<span className={styles.name}>{info.name}</span>
						<IconButton
							icon={ArrowUpIcon}
							label={`${info.name}を上へ`}
							disabled={index === 0}
							onClick={() => place(index, index - 1)}
						/>
						<IconButton
							icon={ArrowDownIcon}
							label={`${info.name}を下へ`}
							disabled={index === items.length - 1}
							onClick={() => place(index, index + 1)}
						/>
					</li>
				))}
			</ol>
		</section>
	);
}
