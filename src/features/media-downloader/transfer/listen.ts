import type { RequestSource } from "../stream/inspect";
import { type Action, job } from "./job";
import { portName } from "./portName";

export type Selection = { source: RequestSource; tabId: number };
export type Command = Selection | { id: string; action: Action };

const intervalMs = 350;
const tasks = new Map<string, ReturnType<typeof job>>();

function isCommand(value: object): value is Command {
	if (
		"source" in value &&
		"tabId" in value &&
		typeof value.tabId === "number"
	) {
		const source = value.source;

		return (
			!!source &&
			typeof source === "object" &&
			"url" in source &&
			typeof source.url === "string" &&
			"filename" in source &&
			typeof source.filename === "string" &&
			(!("page" in source) ||
				(!!source.page &&
					typeof source.page === "object" &&
					"context" in source.page &&
					!!source.page.context &&
					typeof source.page.context === "object" &&
					"tabId" in source.page.context &&
					source.page.context.tabId === value.tabId &&
					"url" in source.page.context &&
					typeof source.page.context.url === "string")) &&
			(!("manifest" in source) ||
				source.manifest === undefined ||
				typeof source.manifest === "string") &&
			(!("loginTab" in source) ||
				source.loginTab === undefined ||
				source.loginTab === value.tabId)
		);
	}

	return (
		"id" in value &&
		typeof value.id === "string" &&
		"action" in value &&
		(typeof value.action === "number" ||
			["pause", "resume", "finish", "cancel", "close"].includes(
				String(value.action),
			))
	);
}

function handle(command: object) {
	if (!isCommand(command)) {
		return;
	}

	if ("source" in command) {
		const key = `${command.tabId}:${command.source.url}`;
		const current = tasks.get(key);

		if (
			!current ||
			current.progress.phase === "failed" ||
			(current.progress.phase === "ready" &&
				current.loginTab !== command.source.loginTab)
		) {
			const task = job(command.source, (id) => {
				if (tasks.get(key)?.progress.id === id) {
					tasks.delete(key);
				}
			});
			tasks.set(key, task);
		}

		return;
	}

	for (const [key, task] of tasks) {
		if (task.progress.id === command.id) {
			task.control(command.action);

			if (command.action === "cancel" || command.action === "close") {
				tasks.delete(key);
			}
		}
	}
}

function connect(
	port: browser.runtime.Port,
	onCommand: (value: object) => void,
) {
	const popup = browser.runtime.getURL("popup.html");

	if (port.name !== portName || port.sender?.url?.split("#")[0] !== popup) {
		return;
	}

	const last = { sent: "" };

	function update() {
		const items = [];

		for (const task of tasks.values()) {
			items.push(task.progress);
		}

		const snapshot = JSON.stringify(items);

		if (last.sent !== snapshot) {
			last.sent = snapshot;
			port.postMessage(items);
		}
	}

	port.onMessage.addListener(onCommand);
	const timer = setInterval(update, intervalMs);
	port.onDisconnect.addListener(() => clearInterval(timer));
	update();
}

function saving(message: unknown) {
	if (message === "extbox:saving") {
		return Promise.resolve(
			[...tasks.values()].some((task) => task.progress.phase !== "failed"),
		);
	}
}

export function listen() {
	const enabled = Promise.withResolvers<void>();
	const current = { isActive: false };

	function onCommand(value: object) {
		void enabled.promise.then(() => {
			if (current.isActive) {
				handle(value);
			}
		});
	}

	function opened(port: browser.runtime.Port) {
		connect(port, onCommand);
	}

	browser.runtime.onConnect.addListener(opened);
	browser.runtime.onMessage?.addListener(saving);

	return (isActive: boolean) => {
		current.isActive = isActive;
		enabled.resolve();

		if (!isActive) {
			for (const task of tasks.values()) {
				task.control("cancel");
			}

			tasks.clear();
		}
	};
}
