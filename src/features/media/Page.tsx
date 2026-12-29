import { keys } from "@extension/settings/schema/keys";
import { currentTheme } from "@extension/theme/current";
import "@ui/styles/reset/base.css";
import "@ui/styles/tokens/base.css";
import "@ui/styles/themes/base.css";
import { createRoot } from "react-dom/client";
import { Manager } from "./Manager";

const id = "media";

async function isActive() {
	const [sync, local] = await Promise.all([
		browser.storage.sync.get(id),
		browser.storage.local.get(keys.disabled),
	]);
	const disabled: unknown = local[keys.disabled];

	return (
		sync[id] === true && !(Array.isArray(disabled) && disabled.includes(id))
	);
}

function mount(root: HTMLElement) {
	const app = createRoot(root);

	async function update() {
		const active = await isActive();
		app.render(active ? <Manager /> : <p>メディア保存は無効です</p>);
	}

	browser.storage.onChanged.addListener((changes) => {
		if (id in changes || keys.disabled in changes) {
			void update();
		}
	});
	void update();
}

const root = document.getElementById("root");

if (root) {
	void currentTheme().then((theme) => {
		document.documentElement.dataset.theme = theme;
	});
	mount(root);
}
