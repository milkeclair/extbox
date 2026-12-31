import { listen } from "./listen";

const active = listen();
active(true);
browser.runtime.onMessage.addListener((message, sender) => {
	if (
		message?.service === "media-enabled" &&
		sender.id === browser.runtime.id &&
		!sender.tab
	) {
		active(message.isActive === true);
	}
});
