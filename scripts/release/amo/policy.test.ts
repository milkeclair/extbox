import { expect, test } from "bun:test";
import { publishPolicy } from "./policy";

const policy = {
	id: "sample@example.org",
	text: "保存と同期",
	token: "fixture",
};

test("日本語のポリシーだけを対象アドオンに送る", async () => {
	await publishPolicy(policy, async (url, options) => {
		expect(url).toBe(
			"https://addons.mozilla.org/api/v5/addons/addon/sample%40example.org/eula_policy/",
		);
		expect(options.method).toBe("PATCH");
		expect(options.redirect).toBe("error");
		expect(JSON.parse(String(options.body))).toEqual({
			privacy_policy: { ja: policy.text },
		});

		return new Response();
	});
});

test("ポリシー登録失敗時はレスポンス本文を出力せずに停止する", async () => {
	const request = async () => new Response("sensitive", { status: 403 });
	await expect(publishPolicy(policy, request)).rejects.toThrow(
		/^AMO policy update failed \(HTTP 403\)$/,
	);
});
