import { type ChangeEvent, useRef } from "react";
import { Button } from "./Button";

interface Props {
	label: string;
	accept: string;
	onSelect: (file: File) => void;
}

export function FileButton({ label, accept, onSelect }: Props) {
	const fileInput = useRef<HTMLInputElement>(null);

	function handleImport(event: ChangeEvent<HTMLInputElement>) {
		const input = event.currentTarget;
		const file = input.files?.[0];

		if (file) {
			onSelect(file);
		}

		// 同じファイルを再選択しても change が発火するように選択を解除する。
		input.value = "";
	}

	return (
		<>
			<Button onClick={() => fileInput.current?.click()}>{label}</Button>
			<input
				ref={fileInput}
				hidden
				type="file"
				accept={accept}
				onChange={handleImport}
			/>
		</>
	);
}
