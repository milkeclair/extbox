import { sign, verify } from "node:crypto";

export function signArchive(
	archive: Buffer,
	keys: { privateKey: string; publicKey: string },
) {
	const signature = sign(null, archive, keys.privateKey);

	if (!verify(null, archive, keys.publicKey, signature)) {
		throw Error("Chrome版の署名と更新用公開鍵が一致しません");
	}

	return signature;
}
