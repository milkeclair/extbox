import { expect, test } from "bun:test";
import { network } from "./network";

const origin = "https://example.com";
const response = {
	documentUrl: `${origin}/page`,
	url: `${origin}/media`,
	statusCode: 206,
	method: "GET",
	responseHeaders: [
		{ name: "Content-Type", value: "video/mp4" },
		{ name: "Content-Range", value: "bytes 0-499/8192" },
		{ name: "Content-Length", value: "500" },
	],
};

test("拡張子がない動画をレスポンスから識別して全体の容量を返す", () => {
	expect(network(response, origin)).toEqual({
		url: response.url,
		kind: "video",
		bytes: 8192,
	});
});

test("別サイトのページと容量確認のリクエストは検出しない", () => {
	const documentUrl = `${origin}.example.org/page`;

	expect(network({ ...response, documentUrl }, origin)).toBeUndefined();
	expect(network({ ...response, method: "HEAD" }, origin)).toBeUndefined();
});
