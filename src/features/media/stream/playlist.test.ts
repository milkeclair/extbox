import { expect, test } from "bun:test";
import { playlist } from "./playlist";

const source = "https://example.com/watch/master.m3u8?token=abc";

test("最高画質とその音声の参照だけを残す", () => {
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

	expect(choices.map((item) => item.title)).toEqual(["A"]);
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

test("同じ画素数なら高いビットレートだけを選ぶ", () => {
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
	expect(options).toHaveLength(1);
});

test("解像度がない場合は帯域の大きい配信を選ぶ", () => {
	const master =
		"#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=64000\nlow.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=128000\nhigh.m3u8";

	expect(playlist(source, master)[0].files.get(source)).toContain("high.m3u8");
});

const languages = [
	"#EXTM3U",
	'#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="main",NAME="English",LANGUAGE="en",AUTOSELECT=YES,URI="en.m3u8"',
	'#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="main",NAME="日本語",LANGUAGE="ja",DEFAULT=YES,AUTOSELECT=YES,URI="ja.m3u8"',
	'#EXT-X-STREAM-INF:BANDWIDTH=900000,AUDIO="main"',
	"video.m3u8",
];

test("英語が先頭でも既定の日本語を優先し、変換には選択した音声だけを渡す", () => {
	const options = playlist(source, languages.join("\n"));

	expect(options.map((item) => item.title)).toEqual(["日本語", "English"]);
	expect(options[0].files.get(source)).not.toContain("en.m3u8");
	expect(options[1].files.get(source)).not.toContain("ja.m3u8");
});

test("原音の明示は既定の音声より優先し、別グループを除外する", () => {
	const master = [
		...languages,
		'#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="other",NAME="French",URI="fr.m3u8"',
		'#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="main",NAME="Español",CHARACTERISTICS="public.original-content",URI="es.m3u8"',
	].join("\n");

	expect(playlist(source, master).map((item) => item.title)).toEqual([
		"Español",
		"日本語",
		"English",
	]);
});
