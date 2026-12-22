import { layoutKeys } from "../../storageKeys";
import type { Session } from "../start";
import { applyPreset } from "./apply";
import { listPresets } from "./manual/list";

interface Choice {
	name: string;
	local: boolean;
}

async function select(session: Session, choice: Choice | null) {
	if (session.phase.kind !== "viewing") {
		return "編集または全画面表示を終了してください";
	}

	if (!choice) {
		session.requests.reset();

		return true;
	}

	const valid = session.requests.request();
	const [all, settings] = await Promise.all([
		listPresets(),
		browser.storage.sync.get(layoutKeys.motion),
	]);

	if (!valid()) {
		return "ページが変わりました。選び直してください";
	}

	const preset = all.find(
		(item) => item.name === choice.name && Boolean(item.local) === choice.local,
	);

	if (!preset) {
		return "保存した配置が見つかりません";
	}

	const error = await applyPreset(session, {
		preset,
		hasMotion: settings[layoutKeys.motion] !== false,
	});

	return error ?? true;
}

export function listenPresets(session: Session, signal: AbortSignal) {
	function receive(message: unknown) {
		if (
			!message ||
			typeof message !== "object" ||
			!("id" in message) ||
			message.id !== layoutKeys.id ||
			!("preset" in message) ||
			!("url" in message)
		) {
			return;
		}

		if (message.url !== location.href) {
			return Promise.resolve("ページが変わりました。選び直してください");
		}

		const { preset } = message;

		if (preset === null) {
			return select(session, null);
		}

		if (
			typeof preset === "object" &&
			"name" in preset &&
			typeof preset.name === "string" &&
			"local" in preset &&
			typeof preset.local === "boolean"
		) {
			return select(session, { name: preset.name, local: preset.local }).catch(
				() => "配置を適用できませんでした",
			);
		}
	}

	browser.runtime.onMessage.addListener(receive);
	signal.addEventListener("abort", () =>
		browser.runtime.onMessage.removeListener(receive),
	);
}
