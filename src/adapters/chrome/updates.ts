import type { ScheduleUpdates } from "@contracts/updates";

const host = "com.milkeclair.extbox";
const alarm = "extbox:check";
const retry = "extbox:retry";
const periodInMinutes = 360;
const delayInMinutes = 10;

async function busy() {
	if (await browser.offscreen.hasDocument()) {
		const saving = await browser.runtime
			.sendMessage("extbox:saving")
			.catch(() => true);

		if (saving !== false) {
			return true;
		}
	}

	if (await browser.permissions.contains({ permissions: ["downloads"] })) {
		const filter: browser.downloads.DownloadQuery = {};
		filter.state = "in_progress";
		const downloads = await browser.downloads.search(filter);

		if (downloads.some((file) => file.byExtensionId === browser.runtime.id)) {
			return true;
		}
	}

	const tabs = await browser.tabs.query({});
	const results = await Promise.all(
		tabs.map((tab) => {
			if (tab.id === undefined) {
				return false;
			}

			return browser.tabs
				.sendMessage(tab.id, "extbox:editing", { frameId: 0 })
				.catch(() => false);
		}),
	);

	return results.some(Boolean);
}

async function update() {
	const version = browser.runtime.getManifest().version;
	const pending = await browser.runtime.sendNativeMessage(host, {
		action: "check",
		version,
	});

	if (pending.status !== "ready") {
		return;
	}

	if (await busy()) {
		browser.alarms.create(retry, { delayInMinutes });

		return;
	}

	const applied = await browser.runtime.sendNativeMessage(host, {
		action: "activate",
		version,
	});

	if (applied.status === "reload") {
		browser.runtime.reload();
	}
}

function check() {
	void navigator.locks
		.request(alarm, { ifAvailable: true }, async (lock) => {
			if (lock) {
				await update();
			}
		})
		.catch((error) => console.warn("Extbox の更新を確認できません", error));
}

export const scheduleUpdates: ScheduleUpdates = () => {
	function start() {
		browser.alarms.create(alarm, { periodInMinutes });
		check();
	}

	browser.alarms.onAlarm.addListener(({ name }) => {
		if (name === alarm || name === retry) {
			check();
		}
	});
	browser.runtime.onStartup.addListener(start);
	browser.runtime.onInstalled.addListener(start);
};
