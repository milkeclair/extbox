import { IconButton } from "../actions/IconButton";
import { MinusIcon } from "../icons/Minus";
import { PlusIcon } from "../icons/Plus";

interface Props {
	label: string;
	value: number;
	range: { min: number; max: number; step: number };
	unit?: string;
	onChange: (value: number) => void;
}
export function Stepper({
	label,
	value,
	range: { min, max, step },
	unit,
	onChange,
}: Props) {
	return (
		<div className="wide stepper">
			<span>{label}</span>
			<IconButton
				label={`${label}を減らす`}
				icon={MinusIcon}
				disabled={value <= min}
				onClick={() => onChange(Math.max(min, value - step))}
			/>
			<output>
				{value}
				{unit}
			</output>
			<IconButton
				label={`${label}を増やす`}
				icon={PlusIcon}
				disabled={value >= max}
				onClick={() => onChange(Math.min(max, value + step))}
			/>
		</div>
	);
}
