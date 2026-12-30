// MediaSource の blob URL はプレイヤーの参照用で、ファイルとしては読み出せない。
export async function unavailable(urls: string[]) {
	async function readable(url: string) {
		try {
			const response = await fetch(url);
			await response.body?.cancel();

			return (
				response.ok &&
				/^(image|video|audio)\//i.test(
					response.headers.get("Content-Type") ?? "",
				)
			);
		} catch {
			return false;
		}
	}

	const results = await Promise.all(
		urls.map(async (url) => ((await readable(url)) ? [] : [url])),
	);

	return results.flat();
}
