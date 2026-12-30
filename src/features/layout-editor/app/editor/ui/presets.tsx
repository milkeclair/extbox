import { Button } from "@ui/components/actions/Button";
import { SelectInput } from "@ui/components/forms/SelectInput";
import { TextInput } from "@ui/components/forms/TextInput";
import { useState } from "react";
import type { Surface } from "./components/surface";

const nameLimit = 50;
const pathLimit = 256;

interface Entry {
	name: string;
	pattern: string;
	load: () => void;
	remove: () => void;
}

interface Options {
	ui: Pick<Surface, "display" | "overlay">;
	submit: (name: string, pattern: string) => void;
}

function PresetFields({ submit }: Pick<Options, "submit">) {
	const pathname = location.pathname;
	const [name, setName] = useState("");
	const [scope, setScope] = useState(pathname);
	const [path, setPath] = useState(pathname);
	const siblings = `${pathname.slice(0, pathname.lastIndexOf("/") + 1)}*`;

	return (
		<>
			<TextInput
				className="wide"
				aria-label="配置名"
				placeholder="配置名"
				maxLength={nameLimit}
				value={name}
				onChange={(event) => setName(event.currentTarget.value)}
			/>
			<SelectInput
				className="wide"
				aria-label="適用範囲"
				value={scope}
				onChange={(event) => {
					const next = event.currentTarget.value;
					setScope(next);
					setPath(next || pathname);
				}}
			>
				<option value={pathname}>このパス</option>
				<option value={siblings}>同じ階層</option>
				<option value="/*">サイト全体</option>
				<option value="">カスタム</option>
			</SelectInput>
			<TextInput
				className="wide"
				aria-label="対象パス"
				maxLength={pathLimit}
				value={path}
				readOnly={Boolean(scope)}
				onChange={(event) => setPath(event.currentTarget.value)}
			/>
			<Button className="wide" onClick={() => submit(name, path)}>
				プリセットを保存
			</Button>
		</>
	);
}

function PresetRow({ entry }: { entry: Entry }) {
	const scope = `自動適用: ${entry.pattern}`;

	return (
		<div className="wide layerRow">
			<Button title={scope} onClick={entry.load}>
				{entry.name}
				<small>{scope}</small>
			</Button>
			<Button
				onClick={() => {
					if (confirm("この配置を削除しますか？")) {
						entry.remove();
					}
				}}
			>
				削除
			</Button>
		</div>
	);
}

export function presetPanel({ ui, submit }: Options) {
	const heading = <strong>このサイトの配置</strong>;
	const panel = { active: ui.display("panel", heading) };

	function close() {
		ui.display("panel", null);
		ui.overlay.layer.focus();
	}

	function show(entries: Entry[]) {
		if (!panel.active()) {
			return;
		}

		panel.active = ui.display(
			"panel",
			<>
				{heading}
				<PresetFields submit={submit} />
				{entries.map((entry) => (
					<PresetRow key={entry.name} entry={entry} />
				))}
				<Button className="wide" onClick={close}>
					閉じる
				</Button>
			</>,
		);
	}

	return { show, active: () => panel.active() };
}
