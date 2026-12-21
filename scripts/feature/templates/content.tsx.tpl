import { defineContent } from "@extension/content/define";
import styles from "./content.module.css";

export default defineContent({
	setup({ insert }) {
		insert({
			target: document.body,
			position: "beforeend",
			content: <div className={styles.container}>{{id}}</div>,
		});
	},
});
