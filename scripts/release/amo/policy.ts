import listing from "./listing.json";

export async function publishPolicy(
	{ id, text, token }: { id: string; text: string; token: string },
	request: (url: string, options: RequestInit) => Promise<Response> = fetch,
) {
	const response = await request(
		`https://addons.mozilla.org/api/v5/addons/addon/${encodeURIComponent(id)}/eula_policy/`,
		{
			method: "PATCH",
			redirect: "error",
			headers: {
				Authorization: token,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				privacy_policy: { [listing.default_locale]: text },
			}),
		},
	);

	if (!response.ok) {
		throw Error(`AMO policy update failed (HTTP ${response.status})`);
	}
}
