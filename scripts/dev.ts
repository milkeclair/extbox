import { watch } from "node:fs";

let timer: Timer;
function build() {
	Bun.spawnSync(["bun", "run", "build"], {
		stdout: "inherit",
		stderr: "inherit",
	});
}
build();
for (const dir of ["src", "public", "scripts"])
	watch(dir, { recursive: true }, (_, file) => {
		if (file === "registry.ts" || file === "settingsRegistry.ts") return;
		clearTimeout(timer);
		timer = setTimeout(build, 150);
	});
