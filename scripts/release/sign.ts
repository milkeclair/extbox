import { readFileSync, writeFileSync } from "node:fs";
import { signArchive } from "./chrome/sign";

if (import.meta.main) {
	const path = process.argv[2];
	const privateKey = process.env.CHROME_SIGNING_KEY;
	const publicKey = readFileSync("native/updater/payload/signing.pub", "utf8");

	if (!privateKey || !path) {
		throw Error("署名用の鍵または対象がありません");
	}

	const signature = signArchive(readFileSync(path), { privateKey, publicKey });
	writeFileSync(`${path}.sig`, signature, { flag: "wx" });
}
