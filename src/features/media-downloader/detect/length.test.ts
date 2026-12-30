import { expect, test } from "bun:test";
import { fileBytes } from "./length";

test("部分応答では受信した断片の長さを総容量として扱わない", () => {
	const chunk = 200;
	const partial = 206;
	const full = 200;
	const total = 12000000000;
	const headers = new Headers({ "Content-Length": "200" });

	expect(fileBytes(full, headers)).toBe(chunk);
	expect(fileBytes(partial, headers)).toBeUndefined();
	headers.set("Content-Range", `bytes 0-199/${total}`);
	expect(fileBytes(partial, headers)).toBe(total);
});
