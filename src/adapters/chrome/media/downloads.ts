import { rpc } from "./rpc";

export function downloads() {
	return {
		download: ({ url, filename }: { url: string; filename: string }) =>
			rpc({ op: "download", url, filename }),
		search: ({ id }: { id: number }) => rpc({ op: "search", id }),
		cancel: (id: number) => rpc({ op: "cancel", id }),
		removeFile: (id: number) => rpc({ op: "remove", id }),
	};
}
