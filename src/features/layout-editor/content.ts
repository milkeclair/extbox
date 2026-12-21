import { start } from "./app/start";

const marker = Symbol.for("extbox.layout-editor");

if (!Object.hasOwn(globalThis, marker)) {
	Object.defineProperty(globalThis, marker, {
		value: true,
		configurable: true,
	});
	start(marker);
}
