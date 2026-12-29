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
	const selected = choices.at(-1)?.files.get(source);

	expect(choices.map((item) => item.title)).toEqual([
		"640x360 500 kbps",
		"1280x720 900 kbps",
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
