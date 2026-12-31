export type Menus = Pick<
	typeof browser.menus,
	"create" | "removeAll" | "onClicked"
>;
