function elapsed(value: string) {
	const parts = /^PT(?:(\d+)H)?(?:(\d+)M)?([\d.]+S)?$/.exec(value);
	const minute = 60;

	if (!parts) {
		return 0;
	}

	return (
		Number(parts[1] ?? 0) * minute ** 2 +
		Number(parts[2] ?? 0) * minute +
		Number.parseFloat(parts[3] ?? "0")
	);
}

export function tracks(text: string) {
	const doc = new DOMParser().parseFromString(text, "application/xml");
	const root = doc.documentElement;
	const periods = doc.getElementsByTagNameNS("*", "Period");

	if (
		root.localName !== "MPD" ||
		periods.length !== 1 ||
		root.getAttribute("type") === "dynamic" ||
		doc.getElementsByTagNameNS("*", "ContentProtection").length
	) {
		throw new DOMException(
			"保護された配信または未対応のDASH形式です",
			"MediaError",
		);
	}

	const period = periods[0];
	const seconds = elapsed(
		period.getAttribute("duration") ??
			root.getAttribute("mediaPresentationDuration") ??
			"",
	);
	const representations = [
		...period.getElementsByTagNameNS("*", "Representation"),
	].map((rep) => {
		const group = rep.parentElement;
		const type =
			rep.getAttribute("mimeType") ??
			group?.getAttribute("mimeType") ??
			group?.getAttribute("contentType") ??
			"";

		return { rep, group, type };
	});

	const audio = representations.find((track) => track.type.startsWith("audio"));
	const videos = representations.filter((track) =>
		track.type.startsWith("video"),
	);

	return { root, period, seconds, audio, videos };
}
