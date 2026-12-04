import { SITES } from "./sites.js";

// Second-level labels that sit under a country ending (com.hk, co.uk), so "hsbc.com.hk" is the
// name "hsbc" with the ending "com.hk", not a site called "com".
const SECOND_LEVEL_LABELS = new Set(["com", "net", "org", "edu", "gov", "co", "ac", "idv"]);

// Country endings that are common slips for .com, so "paypal.co" is treated like "paypal.top".
const TYPO_ENDINGS = new Set(["co", "cm", "om"]);

// Words scam addresses glue to a real name: "hsbc-secure", "paypalverify", "myhsbc".
const BAIT_WORDS = new Set([
    "account", "app", "auth", "bonus", "help", "hk", "login", "my", "official", "online", "pay",
    "payment", "refund", "secure", "service", "shop", "signin", "store", "support", "update", "verify",
    "wallet",
]);

// Characters that look like a Latin letter or digit in an address bar: Cyrillic, Greek and
// Armenian letters, digits, and a few Latin variants. Visual matches only, so "i" and "l" stay apart.
const LOOKALIKE_LETTERS = new Map(Object.entries({
    "0": "o", "1": "l", "ı": "i", "ɡ": "g",
    "а": "a", "е": "e", "ё": "e", "і": "i", "ј": "j", "о": "o", "р": "p", "с": "c", "ѕ": "s",
    "у": "y", "х": "x", "һ": "h", "ԁ": "d", "ԛ": "q", "ԝ": "w", "ӏ": "l",
    "α": "a", "ι": "i", "κ": "k", "ν": "v", "ο": "o", "ρ": "p", "τ": "t", "υ": "u", "ϲ": "c",
    "օ": "o", "ս": "u", "հ": "h", "ո": "n",
}));

// Letter pairs that read as one letter at a glance.
const LOOKALIKE_PAIRS = [["rn", "m"], ["vv", "w"]];

// Punycode (RFC 3492) parameters for decoding xn-- labels.
const PUNY_BASE = 36;
const PUNY_TMIN = 1;
const PUNY_TMAX = 26;
const PUNY_SKEW = 38;
const PUNY_DAMP = 700;
const PUNY_INITIAL_BIAS = 72;
const PUNY_INITIAL_CODE = 128;

const BRANDS = SITES.map((site) => ({ site, label: site.domains[0].split(".")[0] }))
    .map((brand) => ({ ...brand, skeleton: toSkeleton(brand.label) }));


/**
 * Check an address against the protected sites.
 * Only http and https addresses with a dotted host name are checked; the real sites and their
 * subdomains always pass.
 *
 * Parameters:
 *     Mandatory:
 *         - url (string): The address being opened, e.g. "https://g00gle.com/login".
 * Returns:
 *     object | null: null when the address is fine, else the match:
 *         { host, shownHost, site, realDomain, reason, owner }. reason is one of "prefix",
 *         "ending", "lookalike", "borrowed" or "typo"; owner is the part of the host that
 *         really decides who runs the site, in ASCII form ("verify-now.top", "xn--pple-43d.com").
 * Example:
 *     "https://xn--pple-43d.com" -> { shownHost: "аpple.com", site: Apple, reason: "lookalike", ... }
 */
export function checkURL(url) {
    const parsed = URL.parse(url);

    if (!parsed || !["http:", "https:"].includes(parsed.protocol)) {
        return null;
    }

    const host = parsed.hostname.replace(/\.$/, "");

    if (!host.includes(".") || /^[\d.]+$/.test(host) || host.startsWith("[") || findRealSite(host)) {
        return null;
    }

    const shownHost = toUnicodeHost(host);
    const bareHost = shownHost.replace(/^www\./, "");
    const labels = shownHost.split(".");
    const endingSize = labels.length >= 3 && labels.at(-1).length === 2 && SECOND_LEVEL_LABELS.has(labels.at(-2)) ? 2 : 1;
    const nameLabels = labels.slice(0, -endingSize);
    const ownerLabel = nameLabels.at(-1);
    const ownerSkeleton = toSkeleton(ownerLabel);
    const subdomainSkeletons = nameLabels.slice(0, -1).map(toSkeleton);
    // Named in ASCII, so a Cyrillic copy of "apple.com" never reads as the real thing in a sentence.
    const owner = host.split(".").slice(-endingSize - 1).join(".");
    const isCountryEnding = labels.at(-1).length === 2 && !TYPO_ENDINGS.has(labels.at(-1));

    for (const { site, label, skeleton } of BRANDS) {
        const matchFor = (reason, realDomain = site.domains[0]) => ({ host, shownHost, site, realDomain, reason, owner });
        const prefixDomain = site.domains
            .filter((domain) => bareHost.startsWith(`${domain}.`))
            .toSorted((first, second) => second.length - first.length)[0];

        if (prefixDomain) {
            return matchFor("prefix", prefixDomain);
        }

        if (ownerLabel === label) {
            if (!isCountryEnding) {
                return matchFor("ending");
            }

            continue;
        }

        if (ownerSkeleton === skeleton) {
            return matchFor("lookalike");
        }

        if (isBorrowedName(ownerSkeleton, skeleton)) {
            return matchFor("borrowed");
        }

        if (ownerLabel.length >= 4 && editDistance(ownerSkeleton, skeleton) <= allowedTypos(skeleton)) {
            return matchFor("typo");
        }

        if (subdomainSkeletons.some((each) => each.split("-").includes(skeleton))) {
            return matchFor("borrowed");
        }
    }

    return null;
}


/**
 * Find the protected site a host belongs to, counting subdomains.
 *
 * Parameters:
 *     Mandatory:
 *         - host (string): A host name in ASCII form, e.g. "accounts.google.com".
 * Returns:
 *     object | undefined: The site from SITES, or undefined when the host is not one of them.
 */
export function findRealSite(host) {
    return SITES.find((site) => site.domains.some((domain) => host === domain || host.endsWith(`.${domain}`)));
}


/**
 * Line up a shown host against the real domain, character by character, for the correction marks.
 * Uses the edit distance table and walks back from its end, preferring matches over changes.
 *
 * Parameters:
 *     Mandatory:
 *         - shownHost (string): The host as the user saw it, e.g. "g00gle.com".
 *         - realDomain (string): The real domain, e.g. "google.com".
 * Returns:
 *     Array<{type: string, char: string, fix: string}>: One entry per character in reading order.
 *         type "same" and "swap" (char shown, fix is the right character), "extra" (char shown,
 *         not in the real domain) or "missing" (nothing shown, fix is the absent character).
 * Example:
 *     ("g00gle.com", "google.com") -> [same g, swap 0/o, swap 0/o, same g, ...]
 */
export function alignHosts(shownHost, realDomain) {
    const shown = Array.from(shownHost);
    const real = Array.from(realDomain);
    const costs = Array.from({ length: shown.length + 1 }, (_, row) =>
        Array.from({ length: real.length + 1 }, (_, column) => (row === 0 ? column : column === 0 ? row : 0)));

    for (let row = 1; row <= shown.length; row++) {
        for (let column = 1; column <= real.length; column++) {
            const swapCost = shown[row - 1] === real[column - 1] ? 0 : 1;
            costs[row][column] = Math.min(
                costs[row - 1][column - 1] + swapCost,
                costs[row - 1][column] + 1,
                costs[row][column - 1] + 1,
            );
        }
    }

    const steps = [];
    let row = shown.length;
    let column = real.length;

    while (row > 0 || column > 0) {
        const isDiagonal = row > 0 && column > 0;
        const swapCost = isDiagonal && shown[row - 1] === real[column - 1] ? 0 : 1;

        if (isDiagonal && costs[row][column] === costs[row - 1][column - 1] + swapCost) {
            steps.push({ type: swapCost ? "swap" : "same", char: shown[row - 1], fix: real[column - 1] });
            row--;
            column--;
        } else if (row > 0 && costs[row][column] === costs[row - 1][column] + 1) {
            steps.push({ type: "extra", char: shown[row - 1], fix: "" });
            row--;
        } else {
            steps.push({ type: "missing", char: "", fix: real[column - 1] });
            column--;
        }
    }

    return steps.reverse();
}


/**
 * Turn the xn-- labels of a host back into the characters the address bar shows.
 *
 * Parameters:
 *     Mandatory:
 *         - host (string): A host name in ASCII form, e.g. "xn--pple-43d.com".
 * Returns:
 *     string: The host in Unicode, e.g. "аpple.com". A label that fails to decode stays as it was.
 */
export function toUnicodeHost(host) {
    return host.split(".").map((label) => {
        if (!label.startsWith("xn--")) {
            return label;
        }

        try {
            return decodePunycode(label.slice(4));
        } catch {
            return label;
        }
    }).join(".");
}


/**
 * Whether a label is a real name with bait words around it: "hsbc-secure", "paypalverify", "myhsbc".
 * Both are compared as skeletons, so "g00gle-login" counts too.
 *
 * Parameters:
 *     Mandatory:
 *         - ownerSkeleton (string): The skeleton of the label that names the site, e.g. "paypal-verify".
 *         - brandSkeleton (string): The skeleton of the real name, e.g. "paypal".
 * Returns:
 *     boolean: true when the name is a hyphen part of the label or the label is the name plus one
 *         bait word.
 */
function isBorrowedName(ownerSkeleton, brandSkeleton) {
    if (ownerSkeleton.split("-").includes(brandSkeleton)) {
        return true;
    }

    if (ownerSkeleton.startsWith(brandSkeleton)) {
        return BAIT_WORDS.has(ownerSkeleton.slice(brandSkeleton.length));
    }

    return ownerSkeleton.endsWith(brandSkeleton) && BAIT_WORDS.has(ownerSkeleton.slice(0, -brandSkeleton.length));
}


/**
 * Reduce a label to what it looks like: lookalike characters become the Latin letter they copy,
 * accents are dropped and "rn" reads as "m".
 *
 * Parameters:
 *     Mandatory:
 *         - label (string): One label of a host, e.g. "аpple".
 * Returns:
 *     string: The skeleton, e.g. "apple".
 */
function toSkeleton(label) {
    const plainLetters = Array.from(label.normalize("NFKD").replace(/\p{Mark}/gu, "").toLowerCase())
        .map((char) => LOOKALIKE_LETTERS.get(char) ?? char)
        .join("");

    return LOOKALIKE_PAIRS.reduce((text, [pair, letter]) => text.replaceAll(pair, letter), plainLetters);
}


/**
 * How many typed slips still count as the same name: none for short names, which collide with
 * ordinary words, more for long ones.
 *
 * Parameters:
 *     Mandatory:
 *         - brandSkeleton (string): The real name's skeleton, e.g. "hongkongpost".
 * Returns:
 *     number: 0, 1 or 2.
 */
function allowedTypos(brandSkeleton) {
    if (brandSkeleton.length >= 10) {
        return 2;
    }

    return brandSkeleton.length >= 6 ? 1 : 0;
}


/**
 * Edit distance where swapping two neighbouring letters counts as one slip (optimal string alignment).
 *
 * Parameters:
 *     Mandatory:
 *         - first (string): e.g. "googel".
 *         - second (string): e.g. "google".
 * Returns:
 *     number: The fewest single-letter changes between them, e.g. 1.
 */
function editDistance(first, second) {
    const firstChars = Array.from(first);
    const secondChars = Array.from(second);
    const costs = Array.from({ length: firstChars.length + 1 }, (_, row) =>
        Array.from({ length: secondChars.length + 1 }, (_, column) => (row === 0 ? column : column === 0 ? row : 0)));

    for (let row = 1; row <= firstChars.length; row++) {
        for (let column = 1; column <= secondChars.length; column++) {
            const swapCost = firstChars[row - 1] === secondChars[column - 1] ? 0 : 1;
            costs[row][column] = Math.min(
                costs[row - 1][column - 1] + swapCost,
                costs[row - 1][column] + 1,
                costs[row][column - 1] + 1,
            );

            const isTransposed = row > 1 && column > 1
                && firstChars[row - 1] === secondChars[column - 2]
                && firstChars[row - 2] === secondChars[column - 1];

            if (isTransposed) {
                costs[row][column] = Math.min(costs[row][column], costs[row - 2][column - 2] + 1);
            }
        }
    }

    return costs[firstChars.length][secondChars.length];
}


/**
 * Decode the part of a punycode label after "xn--" (RFC 3492, section 6.2).
 *
 * Parameters:
 *     Mandatory:
 *         - encoded (string): e.g. "pple-43d".
 * Returns:
 *     string: The decoded label, e.g. "аpple".
 * Raises:
 *     RangeError: The label is not valid punycode.
 */
function decodePunycode(encoded) {
    const delimiterAt = encoded.lastIndexOf("-");
    const codePoints = Array.from(encoded.slice(0, Math.max(delimiterAt, 0)), (char) => char.codePointAt(0));
    let codePoint = PUNY_INITIAL_CODE;
    let bias = PUNY_INITIAL_BIAS;
    let position = 0;
    let readAt = delimiterAt + 1;

    while (readAt < encoded.length) {
        const oldPosition = position;
        let weight = 1;

        for (let step = PUNY_BASE; ; step += PUNY_BASE) {
            const digit = punycodeDigit(encoded.charCodeAt(readAt++));

            if (Number.isNaN(digit)) {
                throw new RangeError(`Not valid punycode: ${encoded}`);
            }

            position += digit * weight;
            const threshold = Math.min(Math.max(step - bias, PUNY_TMIN), PUNY_TMAX);

            if (digit < threshold) {
                break;
            }

            weight *= PUNY_BASE - threshold;
        }

        bias = adaptBias(position - oldPosition, codePoints.length + 1, oldPosition === 0);
        codePoint += Math.floor(position / (codePoints.length + 1));
        position %= codePoints.length + 1;
        codePoints.splice(position, 0, codePoint);
        position++;
    }

    return String.fromCodePoint(...codePoints);
}


/**
 * The value of one punycode digit: a to z are 0 to 25, 0 to 9 are 26 to 35.
 *
 * Parameters:
 *     Mandatory:
 *         - charCode (number): The character's code.
 * Returns:
 *     number: The digit value, or NaN for a character that is not a punycode digit.
 */
function punycodeDigit(charCode) {
    if (charCode >= 48 && charCode <= 57) {
        return charCode - 22;
    }

    if (charCode >= 97 && charCode <= 122) {
        return charCode - 97;
    }

    return charCode >= 65 && charCode <= 90 ? charCode - 65 : NaN;
}


/**
 * The bias adaptation step of punycode (RFC 3492, section 6.1).
 *
 * Parameters:
 *     Mandatory:
 *         - delta (number): How far the decoder moved since the last code point.
 *         - pointCount (number): Code points decoded so far, plus one.
 *         - isFirst (boolean): Whether this is the first code point.
 * Returns:
 *     number: The new bias.
 */
function adaptBias(delta, pointCount, isFirst) {
    let scaled = isFirst ? Math.floor(delta / PUNY_DAMP) : Math.floor(delta / 2);
    scaled += Math.floor(scaled / pointCount);
    let shift = 0;

    while (scaled > ((PUNY_BASE - PUNY_TMIN) * PUNY_TMAX) / 2) {
        scaled = Math.floor(scaled / (PUNY_BASE - PUNY_TMIN));
        shift += PUNY_BASE;
    }

    return shift + Math.floor(((PUNY_BASE - PUNY_TMIN + 1) * scaled) / (scaled + PUNY_SKEW));
}
