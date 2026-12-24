import {
	fetchurl,
	getAuthTokenOnServer,
	getUserOnServer,
} from "@/helpers/setTokenOnServer";
import UpdateSettingsForm from "@/forms/nfabusiness/settings/updatesettingsform";

// The one document the store and the developer API read their rules from.
// A failed read is handed to the form, which says so instead of rendering
// fields over numbers nobody confirmed
async function getSettings() {
	const res = await fetchurl(`/noadmin/platformsettings`, "GET", "no-cache");
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const NFASettings = async ({ params, searchParams }) => {
	const token = await getAuthTokenOnServer();
	const auth = await getUserOnServer();

	const settings = await getSettings();

	return (
		<div className="container-fluid px-0">
			<UpdateSettingsForm token={token} auth={auth} object={settings} />
		</div>
	);
};

export default NFASettings;
