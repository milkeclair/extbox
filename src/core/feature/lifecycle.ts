import type { Feature } from "../feature/defineFeature";
import { allowed } from "../permissions";
import { read } from "../storage/sync";
import { matchesSite } from "./matches";
export async function execute(f: Feature, url?: string) {
	const state = await read();
	if (!state[f.id] || !(await allowed(f)) || !f.action)
		throw Error("設定で機能を有効にしてください");
	if (!url || !/^https?:/.test(url))
		throw Error("Web ページで実行してください");
	if (!matchesSite(f.matches, url)) throw Error("対象サイトで実行してください");
	const options = Object.fromEntries(
		Object.keys(f.settings ?? {}).map((k) => [k, state[`${f.id}.${k}`]]),
	);
	await f.action.run(url, options);
}
