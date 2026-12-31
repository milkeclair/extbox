declare namespace browser.offscreen {
	function hasDocument(): Promise<boolean>;
	function createDocument(options: {
		url: string;
		reasons: string[];
		justification: string;
	}): Promise<void>;
}
