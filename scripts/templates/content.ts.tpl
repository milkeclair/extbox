import { mount } from "../../core/feature/mount";
import styles from "./content.module.css";

mount("{{id}}", (root) => {
	const element = document.createElement("div");
	element.className = styles.container;
	root.append(element);
});
