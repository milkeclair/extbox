import { expect, test } from "bun:test";
import { choices } from "./choices";
import { playlistReport } from "./playlistReport";

const url = "https://example.com/private/master.m3u8";
const low = new URL("low.m3u8", url).href;
const high = new URL("high.m3u8?private=1", url).href;
const audio = new URL("audio.m3u8", url).href;

const manifest = [
	"#EXTM3U",
	'#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="s",NAME="private",URI="audio.m3u8"',
	'#EXT-X-STREAM-INF:BANDWIDTH=400000,RESOLUTION=1280x720,AUDIO="s"',
	"low.m3u8",
	'#EXT-X-STREAM-INF:BANDWIDTH=900000,RESOLUTION=1920x1080,AUDIO="s"',
	"high.m3u8?private=1",
].join("\n");
const { master } = choices(url, manifest)[0];

test("ページが取得した画質と保存先の画質をクエリまで照合し、接続先を伏せる", () => {
	const selection = {
		lists: new Map([[url, manifest]]),
		observed: new Set([low, `${high}2`]),
	};
	const rows = playlistReport(
		{ url, selection },
		{ path: high, master, reused: new Set() },
	);

	expect(rows).toContainEqual(["失敗した対象", "映像リスト"]);
	expect(rows).toContainEqual(["ページの取得画質", "1280 × 720"]);
	expect(rows).toContainEqual(["Extboxの選択画質", "1920 × 1080"]);
	expect(rows).toContainEqual(["親リスト", "ページから再利用"]);
	expect(JSON.stringify(rows)).not.toMatch(/private|example|m3u8/);
});

test("音声取得失敗時は実際に利用した映像リストとページで取得した複数の画質を示す", () => {
	const selection = { observed: new Set([low, high]) };
	const rows = playlistReport(
		{ url, selection },
		{ path: audio, master, reused: new Set([high]) },
	);

	expect(rows).toContainEqual(["失敗した対象", "音声リスト"]);
	expect(rows).toContainEqual(["ページの取得画質", "1920 × 1080、1280 × 720"]);
	expect(rows).toContainEqual(["映像リスト", "ページから再利用"]);
	expect(rows).toContainEqual(["音声リスト", "取得失敗"]);
});

test("親リストの再取得で失敗した場合は子の取得結果を推測しない", () => {
	const rows = playlistReport(
		{ url, selection: {} },
		{ path: url, master, reused: new Set() },
	);
	expect(rows).toEqual([
		["失敗した対象", "親リスト"],
		["ページの取得画質", "未観測"],
		["Extboxの選択画質", "1920 × 1080"],
	]);
});
