export interface GridRule {
	selector: string;
	mode: "grid" | "masonry";
	direction: "vertical" | "horizontal";
	count: number;
	gap: number;
}

export const limits = { count: 12, gap: 64, minWidth: 160 };
