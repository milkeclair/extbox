import { createRoot } from "react-dom/client";
import { Button } from "../ui/components/Button";
import { useSettings } from "../ui/hooks/useSettings";
import "../ui/styles/reset.css";
import "../ui/styles/tokens.css";
import "../ui/styles/theme.css";
import styles from "./app.module.css";
import { Options } from "./options/Options";
import { Popup } from "./Popup";

const isPopup = location.pathname === "/popup.html";

function App() {
	const { data, run, message } = useSettings();
	if (!data) return <p>{message || "読み込み中…"}</p>;

	return (
		<main className={isPopup ? styles.popup : styles.page}>
			<header className={styles.header}>
				<img src="icon.png" alt="" width={isPopup ? 32 : 48} />
				<h1>Extbox</h1>
				{isPopup && (
					<Button onClick={() => run(browser.runtime.openOptionsPage())}>
						設定
					</Button>
				)}
			</header>
			<div role="status" className={styles.status}>
				{message}
			</div>
			{isPopup ? (
				<Popup data={data} run={run} />
			) : (
				<Options data={data} run={run} />
			)}
		</main>
	);
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
