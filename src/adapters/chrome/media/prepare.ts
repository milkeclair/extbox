export async function prepareTransfers() {
	const ready = await browser.runtime.sendMessage({
		service: "media",
		op: "open",
	});

	if (!ready) {
		throw Error("保存処理を開始できません");
	}
}
