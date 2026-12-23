import { expect, test } from "bun:test";
import { orderedFeatures } from "@app/features/ordered";
import { activeFeatures } from "@extension/feature/active";
import { keys } from "@extension/settings/schema/keys";
import { move } from "./move";

const features = ["alpha", "beta", "gamma", "delta"].map((id) => ({
	id,
	info: { name: id, description: "" },
}));

test("先頭と末尾へ移動しても元の登録順を変更しない", () => {
	const ids = features.map((feature) => feature.id);
	const first = move(ids, { from: 3, to: 0 });
	expect(first).toEqual(["delta", "alpha", "beta", "gamma"]);
	expect(move(first, { from: 0, to: 3 })).toEqual(ids);
	expect(move(ids, { from: 0, to: -1 })).toBe(ids);
});

test("削除済みと重複したIDを無視し、新規機能を末尾に追加する", () => {
	const order = orderedFeatures(features, {
		[keys.order]: "gamma,removed,beta,gamma",
	});
	expect(order.map((feature) => feature.id)).toEqual([
		"gamma",
		"beta",
		"alpha",
		"delta",
	]);
	expect(orderedFeatures(features, {})).toEqual(features);
});

test("ポップアップでは利用可能な機能だけを保存順に表示する", () => {
	const settings = {
		alpha: true,
		beta: true,
		gamma: true,
		delta: true,
		[keys.order]: "delta,gamma,beta,alpha",
	};
	const ordered = orderedFeatures(features, settings);

	const visible = activeFeatures(ordered, {
		settings,
		grants: { alpha: true, gamma: true, delta: true },
		disabled: ["gamma"],
	});
	expect(visible.map((item) => item.id)).toEqual(["delta", "alpha"]);
});
