import { features } from "@generated/features";

// イベントでバックグラウンドが再起動したとき、設定の読み込みを待つと最初の通信を取り逃がす。
const listeners = new Map(
	features.map((feature) => [feature.id, feature.background?.()]),
);

export function updateBackground(id: string, isActive: boolean) {
	listeners.get(id)?.(isActive);
}
