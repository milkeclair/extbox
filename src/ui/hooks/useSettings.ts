import { useEffect, useState } from "react";
import { useSettingsSnapshot } from "./useSettingsSnapshot";

export function useSettings() {
	const [message, setMessage] = useState("");
	const data = useSettingsSnapshot(setMessage);
	const theme = data?.theme;

	useEffect(() => {
		if (theme) document.documentElement.dataset.theme = theme;
	}, [theme]);

	function run(task: Promise<unknown>, success = "") {
		setMessage("");
		task
			.then(() => setMessage(success))
			.catch((error) => setMessage(String(error)));
	}

	return { data, message, run };
}

export type RunTask = ReturnType<typeof useSettings>["run"];
