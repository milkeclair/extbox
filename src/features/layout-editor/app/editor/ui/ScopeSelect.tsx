import { SelectInput } from "@ui/components/forms/SelectInput";
import { presetId } from "../../presets/manual/identity";
import type { Source } from "../../session/selection";

export interface ScopeActions {
	current: () => Source | undefined;
	choose: (index: number) => void;
	showPresets: () => void;
}

export function ScopeSelect({
	scope,
	close,
}: {
	scope: ScopeActions;
	close: () => void;
}) {
	const source = scope.current();
	const selected = source ? (presetId(source.target) ?? "automatic") : "none";

	return (
		<SelectInput
			id="scope"
			aria-label="編集先"
			title={source?.target.name ?? ""}
			value={selected}
			onChange={(event) => {
				const index = event.currentTarget.selectedIndex;
				close();
				scope.choose(index);
			}}
		>
			{!source && (
				<option disabled value="none">
					編集先
				</option>
			)}
			{source?.presets.map((item) => (
				<option
					key={presetId(item) ?? "automatic"}
					value={presetId(item) ?? "automatic"}
				>
					{item.name}（{item.pattern}）
				</option>
			))}
			<option value="">プリセットを作成</option>
		</SelectInput>
	);
}
