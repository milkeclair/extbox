import { expect, test } from "bun:test";
import { unavailable } from "./unavailable";

test("実体のある動画は残して失効済みのblob URLを省く", async () => {
	const video = URL.createObjectURL(new Blob(["video"], { type: "video/mp4" }));
	const expired = URL.createObjectURL(new Blob(["old"], { type: "video/mp4" }));
	URL.revokeObjectURL(expired);

	try {
		expect(await unavailable([video, expired])).toEqual([expired]);
	} finally {
		URL.revokeObjectURL(video);
	}
});
