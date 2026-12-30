import { expect, test } from "bun:test";
import { observe } from "./observe";
import { pending } from "./pending";

const url = new URL("https://example.com/main.m3u8");

test("応答より後に届いた送信情報を受け取り、完了時に破棄する", async () => {
	const request = observe(url);
	const result = request.flags();
	const capture = pending.get(url.href);

	capture?.observed.push(["cookie"]);
	capture?.sent.resolve();
	expect(await result).toEqual(["cookie"]);

	request.dispose();
	expect(pending.has(url.href)).toBe(false);
});

test("同じURLを並列取得して区別できないときはヘッダーの有無を断定しない", async () => {
	const first = observe(url);
	const second = observe(url);
	pending.get(url.href)?.observed.push(["cookie"]);

	expect(await first.flags()).toBeUndefined();
	first.dispose();
	expect(await second.flags()).toBeUndefined();
	second.dispose();
});
