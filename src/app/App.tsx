import { Button } from "@ui/components/actions/Button";
import { createRoot } from "react-dom/client";
import { useSettings } from "./useSettings";
import "@ui/styles/reset/base.css";
import "@ui/styles/tokens/base.css";
import "@ui/styles/themes/base.css";
import styles from "./App.module.css";
import { Options } from "./options/Options";
import { Popup } from "./popup/Popup";
import popupStyles from "./popup/Popup.module.css";

const isPopup = location.pathname === "/popup.html";

function App() {
	const { snapshot, run, message } = useSettings();

	if (!snapshot) {
		return <p>{message || "読み込み中…"}</p>;
	}

	return (
		<main
			className={`${styles.container} ${isPopup ? popupStyles.popup : styles.page}`}
		>
			<div role="status" className={styles.status}>
				{message}
			</div>
			{isPopup ? (
				<Popup snapshot={snapshot} run={run} />
			) : (
				<Options snapshot={snapshot} run={run} />
			)}
			{isPopup && (
				<Button onClick={() => run(browser.runtime.openOptionsPage())}>
					設定
				</Button>
			)}
		</main>
	);
}

const root = document.getElementById("root");

if (root) {
	createRoot(root).render(<App />);
}
