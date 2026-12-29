import { activeTab } from "@extension/content/active";
import { kind } from "../detect/kind";

async function saveBlob(url: string) {
	const response = await fetch(url);
	const blob = await response.blob();

	if (!/^(image|audio|video)\//.test(blob.type)) {
		return false;
	}

	const link = document.createElement("a");
	link.href = URL.createObjectURL(blob);
	link.download = "media";
	link.click();

	const lifetimeMs = 60000;
	setTimeout(() => URL.revokeObjectURL(link.href), lifetimeMs);

	return true;
}

export async function download(
	url: string,
	options?: { tabId: number; filename?: string },
) {
	if (/^(?:blob:|data:)/.test(url)) {
		const tabId = options?.tabId ?? (await activeTab())?.id;

		if (tabId === undefined) {
			throw Error("元のタブを開いてください");
		}

		const [result] = await browser.scripting.executeScript({
			target: { tabId },
			func: saveBlob,
			args: [url],
		});

		if (!result?.result) {
			if (!options) {
				await browser.action.openPopup();

				return;
			}

			throw Error(
				"このファイルは読み込めません。元のタブで再生し直してください",
			);
		}

		return;
	}

	const type = kind(url);

	if (type === "hls" || type === "dash") {
		await browser.action.openPopup();

		return;
	}

	if (!/^https?:\/\//.test(url)) {
		throw Error("単体のメディアファイルを選択してください");
	}

	await browser.downloads.download({
		url,
		filename: options?.filename,
		conflictAction: "uniquify",
	});
}
