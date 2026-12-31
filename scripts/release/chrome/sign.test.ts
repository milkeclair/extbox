import { expect, test } from "bun:test";
import { generateKeyPairSync, verify } from "node:crypto";
import { signArchive } from "./sign";

function pair() {
	return generateKeyPairSync("ed25519", {
		publicKeyEncoding: { type: "spki", format: "pem" },
		privateKeyEncoding: { type: "pkcs8", format: "pem" },
	});
}

test("配布するZIPの全体を署名し、異なる公開鍵では出力しない", () => {
	const keys = pair();
	const archive = Buffer.from("archive");
	const signature = signArchive(archive, keys);
	expect(verify(null, archive, keys.publicKey, signature)).toBe(true);
	expect(verify(null, Buffer.from("changed"), keys.publicKey, signature)).toBe(
		false,
	);
	expect(() =>
		signArchive(archive, { ...keys, publicKey: pair().publicKey }),
	).toThrow();
});
