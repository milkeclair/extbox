import { afterEach, expect, test } from "bun:test";
import { summary } from "./summary";

const original = globalThis.fetch;
const url = "https://example.com/master.m3u8";
const master =
	"#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=500000,RESOLUTION=640x360\nlow.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=2000000,AVERAGE-BANDWIDTH=1000000,RESOLUTION=1280x720\nvideo.m3u8";
const list = "#EXTM3U\n#EXTINF:4,\npart.ts\n#EXTINF:6,\nnext.ts";
const options = { signal: new AbortController().signal, hasPoster: true };

afterEach(() => {
	globalThis.fetch = original;
});

function serve(text: string) {
	const requests: string[] = [];
	Reflect.set(globalThis, "fetch", async (input: URL) => {
		requests.push(input.pathname);

		return new Response(input.pathname === "/master.m3u8" ? master : text);
	});

	return requests;
}

test("保存画面の初期画質で再生時間と容量を見積もり、既存のポスターを使う", async () => {
	const requests = serve(`${list}\n#EXT-X-ENDLIST`);
	const result = await summary(url, options);

	expect(result).toMatchObject({
		dimensions: "1280 × 720",
		duration: 10,
		estimate: 1250000,
	});
	expect(requests).toEqual(["/master.m3u8", "/video.m3u8"]);
});

test("ライブ配信では直近の断片を全体の時間や容量として表示しない", async () => {
	serve(list);
	const result = await summary(url, options);

	expect(result.duration).toBeUndefined();
	expect(result.estimate).toBeUndefined();
});

test("ページが読み込んだ親子の配信リストをプレビューで再取得しない", async () => {
	const requests = serve(list);
	const lists = new Map([
		[url, master],
		[new URL("video.m3u8", url).href, `${list}\n#EXT-X-ENDLIST`],
	]);

	const result = await summary(url, { ...options, lists });

	expect(result.duration).toBe(10);
	expect(requests).toEqual([]);
});
