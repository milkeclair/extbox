import { layoutKeys } from "../../storage/storageKeys";
import type { Session } from "../session/create";
import { applyPreset } from "./apply";
import { choosePresets } from "./choose";
import { key } from "./manual/key";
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
	const all = await listPresets();

	if (!valid()) {
		return "ページが変わりました。選び直してください";
	}

	const preset = all.find(
		(item) => item.name === choice.name && Boolean(item.local) === choice.local,
	);

	if (!preset) {
		return "保存した配置が見つかりません";
	}

	const sources = await choosePresets(all, preset);

	if (!valid()) {
		return "ページが変わりました。選び直してください";
	}

	const error = await applyPreset(session, { preset, sources });

	return error ?? true;
}

export function listenPresets(
	session: Session,
	{ signal, refresh }: { signal: AbortSignal; refresh: () => void },
) {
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

	function changed(
		changes: Record<string, { newValue?: unknown }>,
		area: string,
	) {
		if (
			(area === "sync" || area === "local") &&
			changes[key()] &&
			session.phase.kind === "viewing" &&
			session.preset
		) {
			refresh();
		}
	}

	browser.runtime.onMessage.addListener(receive);
	browser.storage.onChanged.addListener(changed);
	signal.addEventListener("abort", () => {
		browser.runtime.onMessage.removeListener(receive);
		browser.storage.onChanged.removeListener(changed);
	});
}
