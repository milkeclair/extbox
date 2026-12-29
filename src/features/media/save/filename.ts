const maxCharacters = 60;
const invalid = /[\\/:*?"<>|\p{Cc}\p{Cf}]/gu;

export function filename(title: string, extension: string) {
	const text = title.trim().replace(invalid, "_").replace(/^\.+/, "");
	const suffix = text.match(/\.([a-z0-9]+)$/i)?.[1];
	const base =
		suffix && [extension, "m3u8", "mpd"].includes(suffix.toLowerCase())
			? text.slice(0, -suffix.length - 1)
			: text;
	const name = Array.from(base)
		.slice(0, maxCharacters)
		.join("")
		.trim()
		.replace(/[. ]+$/, "");
	const safe = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(name)
		? `_${name}`
		: name;

	return `${safe || "media"}.${extension}`;
}
