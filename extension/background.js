import { checkURL } from "./detect.js";

// Only web pages: the warning page itself and chrome:// pages never reach the listeners.
const WEB_PAGES = { url: [{ schemes: ["http", "https"] }] };

// Before a page loads is the main catch. A short link (bit.ly) only reveals where it goes after its
// server redirects, so the committed address is checked too.
chrome.webNavigation.onBeforeNavigate.addListener((details) => stopLookalike(details, false), WEB_PAGES);
chrome.webNavigation.onCommitted.addListener((details) => stopLookalike(details, true), WEB_PAGES);


/**
 * Send a tab to the warning page when it opens a lookalike address, unless the user chose to
 * trust that host in this browser session.
 * Only the top frame counts: a lookalike inside an iframe cannot take the address bar.
 *
 * Parameters:
 *     Mandatory:
 *         - details (object): The webNavigation event: tabId, frameId and url.
 *         - hasLoaded (boolean): Whether the page already committed, which leaves it in the tab's
 *           history, so the warning page steps back past it.
 */
async function stopLookalike({ tabId, frameId, url }, hasLoaded) {
    if (frameId !== 0) {
        return;
    }

    const match = checkURL(url);

    if (!match) {
        return;
    }

    const { trustedHosts } = await chrome.storage.session.get({ trustedHosts: [] });

    if (trustedHosts.includes(match.host)) {
        return;
    }

    const query = new URLSearchParams({ url, ...(hasLoaded && { loaded: "1" }) });
    await chrome.tabs.update(tabId, { url: chrome.runtime.getURL(`warning.html?${query}`) });
}
