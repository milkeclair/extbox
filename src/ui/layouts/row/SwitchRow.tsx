import { Switch } from "@ui/components/forms/Switch";
import { SettingRow } from "./SettingRow";

interface Props {
	label: string;
	detail?: string;
	ariaLabel?: string;
	checked: boolean;
	onChange: (isEnabled: boolean) => void;
}

export function SwitchRow({ label, detail, ariaLabel, ...props }: Props) {
	return (
		<SettingRow label={label} detail={detail}>
			<Switch label={ariaLabel ?? label} {...props} />
		</SettingRow>
	);
}
