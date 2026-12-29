import { expect, test } from "bun:test";
import { filename } from "./filename";

test("配信の元の拡張子は保存名に重ねない", () => {
	expect(filename("講義.m3u8", "mp4")).toBe("講義.mp4");
	expect(filename("映像.MPD", "mp4")).toBe("映像.mp4");
	expect(filename("clip.mp4", "mp4")).toBe("clip.mp4");
	expect(filename("photo.jpeg", "jpeg")).toBe("photo.jpeg");
});

test("ページタイトルのパス区切りや制御文字から保存先を作らない", () => {
	expect(filename("../a:b\\c\n", "mp4")).toBe("_a_b_c.mp4");
});
