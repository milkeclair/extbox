export async function temporary(
	write: (file: FileSystemWritableFileStream) => Promise<void>,
) {
	const folder = await navigator.storage.getDirectory();
	const name = `extbox-${crypto.randomUUID()}.mp4`;
	const handle = await folder.getFileHandle(name, { create: true });

	try {
		const file = await handle.createWritable();

		try {
			await write(file);
			await file.close();
		} catch (error) {
			await file.abort().catch(() => {});
			throw error;
		}

		const url = URL.createObjectURL(await handle.getFile());

		return {
			url,
			headers: undefined,
			dispose: async () => {
				URL.revokeObjectURL(url);
				await folder.removeEntry(name);
			},
		};
	} catch (error) {
		await folder.removeEntry(name);
		throw error;
	}
}
