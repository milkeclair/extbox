import { resolve } from "node:path";

interface BundleOptions {
	file: string;
	name: string;
	files?: Record<string, string>;
}

export async function bundle(
	target: string,
	{ file, name, files }: BundleOptions,
) {
	const result = await Bun.build({
		entrypoints: [file],
		files,
		outdir: `dist/${target}`,
		plugins: [
			{
				name: "adapter",
				setup(build) {
					build.onResolve({ filter: /^@adapter\// }, ({ path }) => ({
						path: resolve(
							"src/adapters",
							target,
							`${path.slice("@adapter/".length)}.ts`,
						),
					}));
				},
			},
		],
		naming: `${name}.[ext]`,
		target: "browser",
		format: "iife",
		minify: true,
		define: { "process.env.NODE_ENV": '"production"' },
	});

	if (!result.success) {
		throw new AggregateError(result.logs);
	}
}
