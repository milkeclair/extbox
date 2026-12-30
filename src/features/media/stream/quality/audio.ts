interface Language {
	label: string;
	isOriginal: boolean;
	isDefault: boolean;
}

function priority(track: Language) {
	const original =
		track.isOriginal || /\boriginal\b|オリジナル|原語|原音/i.test(track.label);
	const originalRank = 2;

	return original ? originalRank : Number(track.isDefault);
}

export function originalFirst(left: Language, right: Language) {
	return priority(right) - priority(left);
}
