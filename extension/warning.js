import { alignHosts, checkURL } from "./detect.js";

// Alphabets whose letters copy Latin ones; named in the explanation when the address uses them.
const LOOKALIKE_ALPHABETS = ["Cyrillic", "Greek", "Armenian"];

const query = new URLSearchParams(location.search);
const blockedURL = query.get("url") ?? "";
const match = checkURL(blockedURL);

setUpBackButton(query.has("loaded"));

if (match) {
    showMatch(match);
}


/**
 * Fill the page for a stopped address: the two addresses with correction marks, why it was
 * stopped, and the three ways out.
 *
 * Parameters:
 *     Mandatory:
 *         - match (object): What checkURL returned for the stopped address.
 */
function showMatch(match) {
    const { host, shownHost, site, realDomain, owner } = match;
    // "www." is part of the real address too, so it is never marked as extra.
    const steps = alignHosts(shownHost, shownHost.startsWith("www.") ? `www.${realDomain}` : realDomain);
    const goReal = document.querySelector("#go-real");
    const openAnyway = document.querySelector("#open-anyway");

    document.title = `Not ${realDomain}`;
    document.querySelector("#title").textContent = `This is not ${realDomain}`;
    document.querySelector("#compare").hidden = false;
    document.querySelector("#shown-address").replaceChildren(...markAddress(shownHost, steps));
    document.querySelector("#real-label").textContent = `${site.name}’s real address`;
    document.querySelector("#real-address").textContent = realDomain;
    document.querySelector("#reason").textContent = explain(match, steps);

    goReal.href = `https://${realDomain}/`;
    goReal.textContent = `Go to ${realDomain}`;
    goReal.hidden = false;

    openAnyway.textContent = `Open ${owner} anyway`;
    openAnyway.addEventListener("click", () => trustAndOpen(host));
    document.querySelector("#anyway").hidden = false;
}


/**
 * Build the stopped address as proofreading marks: a wrong character in the warning colour with
 * the right one above it, extra characters struck through, a caret where one is missing.
 * Screen readers get the plain address instead.
 *
 * Parameters:
 *     Mandatory:
 *         - shownHost (string): The address as the user saw it.
 *         - steps (Array<object>): alignHosts(shownHost, realDomain).
 * Returns:
 *     Array<Node>: The plain address for screen readers, then the marked one.
 */
function markAddress(shownHost, steps) {
    const plain = Object.assign(document.createElement("span"), { className: "visually-hidden", textContent: shownHost });
    const marked = Object.assign(document.createElement("span"), { ariaHidden: "true" });

    for (const step of steps) {
        const lastChild = marked.lastElementChild;

        if (step.type === "same") {
            marked.append(step.char);
        } else if (step.type === "extra" && lastChild?.className === "extra" && !lastChild.nextSibling) {
            lastChild.append(step.char);
        } else {
            const mark = document.createElement(step.type === "extra" ? "del" : "span");
            mark.className = step.type === "extra" ? "extra" : "fix";
            mark.textContent = step.type === "missing" ? "‸" : step.char;

            if (step.fix) {
                mark.dataset.fix = step.fix;
            }

            marked.append(mark);
        }
    }

    return [plain, marked];
}


/**
 * Say in one or two sentences why the address was stopped, from what the detector found.
 *
 * Parameters:
 *     Mandatory:
 *         - match (object): What checkURL returned.
 *         - steps (Array<object>): alignHosts(shownHost, realDomain), to count the changed characters.
 * Returns:
 *     string: The explanation shown under the addresses.
 */
function explain({ reason, host, shownHost, site, realDomain, owner }, steps) {
    const changedCount = steps.filter((step) => step.type !== "same").length;

    switch (reason) {
        case "prefix":
            return `The address starts with ${realDomain}, but that is only its first part. The site is ${owner}, and whatever you type there goes to whoever runs it.`;
        case "ending":
            return `The name matches, but the ending does not: ${site.name} is at ${realDomain}, and this address ends in .${shownHost.split(".").at(-1)}.`;
        case "typo":
            return `It is ${changedCount === 1 ? "one character" : `${changedCount} characters`} away from ${realDomain}, a difference that is easy to miss when reading fast.`;
        case "borrowed":
            return `It puts the name ${realDomain.split(".")[0]} inside an address that belongs to ${owner}. ${site.name} is at ${realDomain}.`;
        default: {
            const alphabets = LOOKALIKE_ALPHABETS.filter((name) => new RegExp(`\\p{Script=${name}}`, "u").test(shownHost));
            const alphabetNote = alphabets.length ? ` It has letters from the ${alphabets.join(" and ")} alphabet.` : "";
            const hostNote = host === shownHost ? "" : ` Chrome may show it as ${host}.`;

            return `It swaps letters of ${realDomain} for characters that look the same, so it reads as the real address at a glance.${alphabetNote}${hostNote}`;
        }
    }
}


/**
 * Make the back button leave the warning: step back in the tab, past the stopped page when it had
 * already loaded, or close the tab when there is nothing to go back to (a link opened in a new tab).
 *
 * Parameters:
 *     Mandatory:
 *         - hasLoaded (boolean): Whether the stopped page is in the tab's history.
 */
function setUpBackButton(hasLoaded) {
    const goBack = document.querySelector("#go-back");
    const stepsBack = hasLoaded ? 2 : 1;

    if (history.length > stepsBack) {
        goBack.addEventListener("click", () => history.go(-stepsBack));
        return;
    }

    goBack.textContent = "Close this tab";
    goBack.addEventListener("click", async () => {
        const tab = await chrome.tabs.getCurrent();
        await chrome.tabs.remove(tab.id);
    });
}


/**
 * Let a host through until Chrome closes, then open the stopped address.
 *
 * Parameters:
 *     Mandatory:
 *         - host (string): The stopped host in ASCII form, as the background worker compares it.
 */
async function trustAndOpen(host) {
    const { trustedHosts } = await chrome.storage.session.get({ trustedHosts: [] });
    await chrome.storage.session.set({ trustedHosts: [...new Set([...trustedHosts, host])] });
    location.replace(blockedURL);
}
