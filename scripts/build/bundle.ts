interface BundleOptions {
	file: string;
	name: string;
	files?: Record<string, string>;
}

export async function bundle({ file, name, files }: BundleOptions) {
	const result = await Bun.build({
		entrypoints: [file],
		files,
		outdir: "dist",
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
