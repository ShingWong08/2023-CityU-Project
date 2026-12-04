<div align="center">

<img src="docs/favicon.svg" alt="RedirectGuard" width="128">

# RedirectGuard

A Chrome extension that stops lookalike addresses of 31 sites people in Hong Kong sign in to, such as
`hsbc.com.hk.verify-now.top` or `paypal.co`, and sends you to the real one. Every check runs on your computer.

**English** · [繁體中文（香港）](README_zh_HK.md)

[![Download](https://img.shields.io/badge/Download-9FC7B8?style=for-the-badge)](https://github.com/ShingWong08/2023-CityU-Project/archive/refs/heads/main.zip)
[![Project page](https://img.shields.io/badge/Project%20page-C6D3DF?style=for-the-badge)](https://shingwong08.github.io/2023-CityU-Project/)
[![MIT License](https://img.shields.io/badge/MIT%20License-E3E2DA?style=for-the-badge)](LICENSE)
[![Chrome 126+](https://img.shields.io/badge/Chrome%20126%2B-EE9A88?style=for-the-badge)](#install)

[Install](#install) · [Usage](#usage) · [How it works](#how-it-works) · [Development](#development)

</div>

## Features

- **Stops copies of 31 sign-in sites before they load.** 14 in Hong Kong (HSBC, Hang Seng Bank, Bank of China
  (Hong Kong), Bank of East Asia, Citibank, Octopus, AlipayHK, Hongkong Post, HKeToll, CyberDefender, HKTVmall,
  Carousell, Cathay Pacific and CityU) and 17 worldwide, from Google and Apple to PayPal and WhatsApp. The full
  list, with every real domain, is in [`extension/sites.js`](extension/sites.js).
- **Five checks on every address**: a real address used as the start of another (`hsbc.com.hk.verify-now.top`),
  letters from other alphabets, digits or letter pairs passed off as letters (`аpple.com` with a Cyrillic а,
  `g00gle.com`, `arnazon.com`), one or two characters off (`faceboook.com`), a real name inside someone else's
  address (`paypal.com-secure.net`), and the right name on the wrong ending (`paypal.co`).
- **A warning that shows the difference.** The stopped address and the real one sit one above the other in a
  monospaced font: a wrong character is underlined with the right one above it, extra characters are struck
  through, and a caret marks a missing one. Screen readers get the plain addresses.
- **Three ways out**: go to the real site, go back (or close the tab, when the link opened a new one), or open
  the address anyway. "Open anyway" lets that address through until Chrome closes.
- **Short links are checked twice.** A bit.ly link only shows where it leads after its server redirects, so the
  address is checked again once the page starts loading.
- **A toolbar menu of real addresses.** It says whether the open tab is one of the real sites, takes back an
  "Open anyway", and lists every protected site as a link, Hong Kong first. Use it instead of a link in a message.
- **Nothing leaves the computer.** Three permissions and no host permissions: it cannot read the pages you visit,
  and it loads nothing from the network, not even a font.
- **Open source**, licensed under MIT.

## Install

RedirectGuard is not on the Chrome Web Store. Chrome loads it from a folder.

> [!NOTE]
> There is no packaged release. Download the repository as a zip; the extension is the `extension` folder inside it.

| Requirement | Why |
| --- | --- |
| Chrome 126 or later, on a computer | The detector uses `URL.parse`, added in Chrome 126. Chrome on Android and iOS does not run extensions. |
| Developer mode in `chrome://extensions` | Chrome loads an extension from a folder only in Developer mode. |

Other Chromium browsers (Edge, Brave) can load an unpacked extension too, but RedirectGuard has not been tested
in them.

**First install**

1. Download the [zip](https://github.com/ShingWong08/2023-CityU-Project/archive/refs/heads/main.zip) and unzip it
   somewhere you keep files.
2. Open `chrome://extensions` and turn on **Developer mode** at the top right.
3. Press **Load unpacked** and choose the `extension` folder.
4. Open the puzzle-piece menu in the toolbar and pin RedirectGuard, so its button stays in sight.

**Updating**

Download the zip again, replace the files in the folder you loaded, then press the reload arrow on RedirectGuard's
card in `chrome://extensions`.

## Usage

**When a page is stopped**, the tab shows `This is not hsbc.com.hk` (or whichever site was copied), the two
addresses with the differences marked, and one or two sentences on the trick it found. Then:

- **Go to hsbc.com.hk** opens the real site.
- **Go back** returns to the page you came from.
- **Open … anyway** opens the stopped address and lets it through until you close Chrome.

**The toolbar button** answers for the tab in front:

| The tab is on | The menu says |
| --- | --- |
| One of the 31 real sites | `This is the real HSBC Hong Kong` |
| An address you opened anyway | `You let verify-now.top through`, with **Stop letting it through**, which reloads the tab so it is stopped again |
| Any other address | `example.com is not one RedirectGuard watches` |

> [!WARNING]
> RedirectGuard knows only the 31 sites in `sites.js`; a copy of any other site opens as usual. The same name on a
> country ending passes (`google.de`, `amazon.co.jp`), because many real sites live there. It reads addresses, not
> pages, so a page that copies a bank's look on an unrelated address is not stopped. Read the address yourself as
> well.

## How it works

The background worker listens to `chrome.webNavigation`: `onBeforeNavigate` for every page a tab is about to open,
and `onCommitted` for the address a short link turned into. Only the tab's main page is checked, never frames
inside it. When an address matches, the tab is sent to `warning.html` with the address in its query.

[`extension/detect.js`](extension/detect.js) takes the address apart into its labels, finds the part the owner
registered (`verify-now.top` in `hsbc.com.hk.verify-now.top`; two labels for endings such as `.com.hk`), and
compares it with each site's first domain:

| Check | Stopped | Real site | How it is matched |
| --- | --- | --- | --- |
| Prefix | `hsbc.com.hk.verify-now.top` | `hsbc.com.hk` | The address starts with a real domain followed by a dot. |
| Lookalike letters | `аpple.com`, `g00gle.com`, `arnazon.com` | `apple.com`, `google.com`, `amazon.com` | `xn--` labels are decoded, then letters that look alike are mapped to one form: Cyrillic, Greek and Armenian look-alikes, `0` to `o`, `1` to `l`, `rn` to `m`, `vv` to `w`. |
| Typo | `faceboook.com`, `linkedln.com` | `facebook.com`, `linkedin.com` | Edit distance after the mapping: none allowed for names under 6 letters, 1 from 6, 2 from 10. |
| Borrowed name | `paypal.com-secure.net`, `hsbc-secure-login.com` | `paypal.com`, `hsbc.com.hk` | The name stands as a whole word in the address, or next to a bait word such as `login`, `secure` or `verify`. |
| Ending | `paypal.co`, `hktvmall.shop` | `paypal.com`, `hktvmall.com` | The same name on a generic ending. Country endings pass, except `.co`, `.cm` and `.om`, which are common slips for `.com`. |

"Open anyway" keeps the address in `chrome.storage.session`, which Chrome clears when it closes.

## Development

There is nothing to build: Chrome loads `extension/` as it is. The tests and the project page load JavaScript
modules, which browsers refuse over `file://`, so serve the folder first:

```powershell
git clone https://github.com/ShingWong08/2023-CityU-Project.git
cd 2023-CityU-Project
python -m http.server 8000
```

| Task | How | Result |
| --- | --- | --- |
| Detector tests | Open `http://localhost:8000/tests/detect.test.html` | The tab title reads `PASS 56`; a failing case is listed on the page. |
| Project page | Open `http://localhost:8000/docs/` | The page GitHub Pages serves from `docs/`. |
| Toolbar icons | `python tools/make_icons.py` | `extension/icons/icon-16.png` to `icon-128.png`, drawn with the standard library only. |

**Add or change a site** in [`extension/sites.js`](extension/sites.js). Each entry has a name, a region (`hk` or
`global`) and the domains its owner signs people in on. The first domain is where "Go to the real site" leads,
and its first label is the name the checks look for. List every domain the owner uses for sign-in
(`microsoftonline.com` for Microsoft), or the warning fires on the real thing. Add a case to the test page for it.

```
extension/   what Chrome loads: manifest, background worker, detector, warning page, toolbar menu
docs/        the project page, served by GitHub Pages
tests/       the detector's test page
tools/       make_icons.py, which draws the toolbar icons
```

## Support

Bugs and missed addresses go to [GitHub Issues](https://github.com/ShingWong08/2023-CityU-Project/issues). For an
address that was stopped wrongly, or one that should have been stopped, give the full address and the site you
expected it to match.

<a href="https://star-history.com/#ShingWong08/2023-CityU-Project&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=ShingWong08/2023-CityU-Project&type=Date&theme=dark">
    <img alt="Star history" src="https://api.star-history.com/svg?repos=ShingWong08/2023-CityU-Project&type=Date" width="640">
  </picture>
</a>

## History

RedirectGuard started as a 2023 CityU project. The first version showed a warning for one fixed address
(`g00gle.com`); it is kept on the [`legacy-v1`](https://github.com/ShingWong08/2023-CityU-Project/tree/legacy-v1)
branch.

## License

RedirectGuard is released under the [MIT License](LICENSE). The project page loads Reddit Sans and JetBrains Mono
from Google Fonts, both under the SIL Open Font License; the extension itself uses the computer's own fonts.
