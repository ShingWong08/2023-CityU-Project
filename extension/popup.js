import { checkURL, findRealSite } from "./detect.js";
import { SITES } from "./sites.js";

const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

listSites();
showVerdict(tab);


/**
 * Say what RedirectGuard makes of the current tab: the real site, a lookalike the user let
 * through, or an address it has no opinion on.
 *
 * Parameters:
 *     Mandatory:
 *         - tab (object): The active tab; its url is readable because clicking the toolbar
 *           button grants activeTab.
 */
function showVerdict(tab) {
    const url = URL.parse(tab?.url ?? "");

    if (!url || !["http:", "https:"].includes(url.protocol)) {
        return;
    }

    const realSite = findRealSite(url.hostname);

    if (realSite) {
        setVerdict("real", `This is the real ${realSite.name}`, url.hostname);
        return;
    }

    const match = checkURL(url.href);

    if (!match) {
        setVerdict(
            "unknown",
            `${url.hostname} is not one RedirectGuard watches`,
            `It stops copies of ${SITES.length} sites. This address does not look like any of them.`,
        );
        return;
    }

    setVerdict(
        "trusted",
        `You let ${match.owner} through`,
        `It looks like ${match.realDomain} but is not. It will be stopped again after Chrome closes.`,
    );

    const forget = document.querySelector("#forget");
    forget.hidden = false;
    forget.addEventListener("click", async () => {
        const { trustedHosts } = await chrome.storage.session.get({ trustedHosts: [] });
        await chrome.storage.session.set({ trustedHosts: trustedHosts.filter((host) => host !== match.host) });
        await chrome.tabs.reload(tab.id);
        window.close();
    });
}


/**
 * Write the verdict box.
 *
 * Parameters:
 *     Mandatory:
 *         - state (string): "real", "trusted" or "unknown"; the stylesheet colours the dot by it.
 *         - title (string): The first line.
 *         - detail (string): The line under it.
 */
function setVerdict(state, title, detail) {
    document.querySelector("#verdict").dataset.state = state;
    document.querySelector("#verdict-title").textContent = title;
    document.querySelector("#verdict-detail").textContent = detail;
}


/**
 * List every protected site as a link to its real address, Hong Kong ones first.
 */
function listSites() {
    for (const site of SITES) {
        const domain = site.domains[0];
        const link = Object.assign(document.createElement("a"), { href: `https://${domain}/`, target: "_blank" });
        const domainText = Object.assign(document.createElement("span"), { textContent: domain });
        const item = document.createElement("li");

        link.append(site.name, domainText);
        item.append(link);
        document.querySelector(site.region === "hk" ? "#sites-hk" : "#sites-global").append(item);
    }
}
