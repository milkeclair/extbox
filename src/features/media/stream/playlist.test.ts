import { expect, test } from "bun:test";
import { playlist } from "./playlist";

const source = "https://example.com/watch/master.m3u8?token=abc";

test("選択した画質と音声の参照を残し他の画質を混ぜない", () => {
	const master = [
		"#EXTM3U",
		'#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="sound",NAME="A",URI="audio.m3u8"',
		'#EXT-X-STREAM-INF:BANDWIDTH=500000,RESOLUTION=640x360,AUDIO="sound"',
		"low.m3u8",
		'#EXT-X-STREAM-INF:BANDWIDTH=900000,RESOLUTION=1280x720,AUDIO="sound"',
		"high.m3u8?quality=high",
	].join("\n");
	const choices = playlist(source, master);
	const selected = choices[0].files.get(source);

	expect(choices.map((item) => item.title)).toEqual([
		"1280x720 900 kbps",
		"640x360 500 kbps",
	]);
	expect(selected).toContain("audio.m3u8");
	expect(selected).toContain(
		"https://example.com/watch/high.m3u8?quality=high",
	);
	expect(selected).not.toContain("low.m3u8");
});

test("保護された配信と欠落したリストを拒否する", () => {
	for (const line of [
		'#EXT-X-KEY:METHOD=SAMPLE-AES,KEYFORMAT="example"',
		"#EXT-X-GAP",
		"#EXT-X-STREAM-INF:BANDWIDTH=1",
		"#EXT-X-STREAM-INF:BANDWIDTH=1\nfile:///clip",
	]) {
		expect(() => playlist(source, `#EXTM3U\n${line}`)).toThrow();
	}
});

test("配信終了済みの一覧だけを再利用しライブは再取得する", () => {
	const live = "#EXTM3U\n#EXTINF:4,\npart.ts";
	const recorded = `${live}\n#EXT-X-ENDLIST`;

	expect(playlist(source, recorded)[0].files.get(source)).toBe(recorded);
	expect(playlist(source, live)[0].files.has(source)).toBe(false);
	expect(() => playlist(source, "#EXTM3U")).toThrow();
});

test("同じ画素数なら高いビットレートを優先し、低い画質も選べる", () => {
	const master = [
		"#EXTM3U",
		"#EXT-X-STREAM-INF:BANDWIDTH=9000000,RESOLUTION=640x360",
		"small.m3u8",
		"#EXT-X-STREAM-INF:BANDWIDTH=2000000,RESOLUTION=1920x1080",
		"medium.m3u8",
		"#EXT-X-STREAM-INF:BANDWIDTH=4000000,RESOLUTION=1920x1080",
		"large.m3u8",
	].join("\n");
	const options = playlist(source, master);

	expect(options[0].files.get(source)).toContain("large.m3u8");
	expect(options.at(-1)?.files.get(source)).toContain("small.m3u8");
});

test("解像度がない場合は帯域の大きい配信を先頭にする", () => {
	const master =
		"#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=64000\nlow.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=128000\nhigh.m3u8";

	expect(playlist(source, master)[0].title).toBe("128 kbps");
});
