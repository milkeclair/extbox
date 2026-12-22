export async function sendToTab<T extends { id: string }>(
	tabId: number,
	message: T,
) {
	const send = () => browser.tabs.sendMessage(tabId, message, { frameId: 0 });
	const reply: unknown = await send().catch(() => undefined);

	if (reply !== undefined) {
		return check(reply);
	}

	// 初回のみ注入する。受信側での適用失敗は再実行しない。
	await browser.scripting.executeScript({
		target: { tabId },
		files: [`${message.id}.content.js`],
	});

	check(await send());
}

function check(reply: unknown) {
	if (reply !== true) {
		throw Error(
			typeof reply === "string" ? reply : "ページを再読み込みしてください",
		);
	}
}
