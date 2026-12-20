import { watch } from "node:fs";

function build() {
	Bun.spawnSync(["bun", "run", "build"], {
		stdout: "inherit",
		stderr: "inherit",
	});
}

const scheduledBuild = setTimeout(build, 150);

for (const dir of ["src", "public", "scripts"]) {
	watch(dir, { recursive: true }, (_event, file) => {
		// 生成ファイルの変更まで拾うと、ビルドが繰り返される。
		if (
			dir === "src" &&
			(file === "generated" || file?.startsWith("generated/"))
		) {
			return;
		}

		scheduledBuild.refresh();
	});
}
