const target = process.argv[2];

if (target && target !== "firefox" && target !== "chrome") {
	throw Error("ビルド先には firefox または chrome を指定してください");
}

export const targets = target ? [target] : ["firefox", "chrome"];
