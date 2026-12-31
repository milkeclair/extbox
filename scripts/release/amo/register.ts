import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { publishPolicy } from "./policy";

const tokenLifetime = 60;
const secondMs = 1000;

function encode(value: object) {
	return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function authorization() {
	const issuer = process.env.WEB_EXT_API_KEY;
	const secret = process.env.WEB_EXT_API_SECRET;

	if (!issuer || !secret) {
		throw Error("Missing AMO credentials");
	}

	const now = Math.floor(Date.now() / secondMs);
	const header = encode({ alg: "HS256", typ: "JWT" });
	const claims = encode({
		iss: issuer,
		iat: now,
		exp: now + tokenLifetime,
		jti: crypto.randomUUID(),
	});
	const token = `${header}.${claims}`;
	const signature = createHmac("sha256", secret)
		.update(token)
		.digest("base64url");

	return `JWT ${token}.${signature}`;
}

if (import.meta.main) {
	const manifest = JSON.parse(
		readFileSync("dist/firefox/manifest.json", "utf8"),
	);
	const policy = readFileSync("PRIVACY.md", "utf8").trim();

	if (!policy) {
		throw Error("Missing privacy policy");
	}

	await publishPolicy({
		id: manifest.browser_specific_settings.gecko.id,
		text: policy,
		token: authorization(),
	});
}
