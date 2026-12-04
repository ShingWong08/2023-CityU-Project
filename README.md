# RedirectGuard

A Chrome extension that stops lookalike addresses of 31 sites people in Hong Kong sign in to (HSBC,
Octopus, Hongkong Post, PayPal, Google and others) and points you to the real one. Every check runs
on your computer; nothing is sent anywhere.

Project page: [`docs/`](docs/index.html), served by GitHub Pages once Pages is set to the `docs`
folder.

## What it stops

Before a tab opens a page, RedirectGuard compares the address with the real domains in
[`extension/sites.js`](extension/sites.js). It stops five kinds of copy:

| Check | Example | Real site |
| --- | --- | --- |
| A real address used as the start of another | `hsbc.com.hk.verify-now.top` | `hsbc.com.hk` |
| Letters from other alphabets, or digits for letters | `аpple.com` (Cyrillic а), `g00gle.com` | `apple.com`, `google.com` |
| One or two characters off | `arnazon.com`, `linkedln.com` | `amazon.com`, `linkedin.com` |
| A real name inside someone else's address | `paypal.com-secure.net`, `hsbc-secure-login.com` | `paypal.com`, `hsbc.com.hk` |
| The right name on the wrong ending | `paypal.co`, `hktvmall.shop` | `paypal.com`, `hktvmall.com` |

A stopped page shows both addresses with the differences marked, says which trick it found, and
offers three ways out: go to the real site, go back, or open it anyway. "Open anyway" lets that
address through until Chrome closes; the toolbar button can undo it sooner.

Short links (bit.ly and the like) are checked again once they redirect, since only then is the
real address known.

## Install

RedirectGuard is not on the Chrome Web Store, so Chrome loads it from a folder.

1. Download the repository ([zip](https://github.com/ShingWong08/2023-CityU-Project/archive/refs/heads/main.zip))
   and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** at the top right.
3. Press **Load unpacked** and choose the `extension` folder.
4. Pin RedirectGuard from the puzzle menu to keep its button in the toolbar.

It needs Chrome 126 or later.

## What it does not do

- It knows only the 31 sites in `sites.js`. A fake copy of any other site opens as usual.
- The same name on a country ending passes (`google.de`, `amazon.co.jp`), because many real sites
  live there.
- It reads addresses, not pages, so a page that copies a bank's look on an unrelated address
  (`win-a-prize.top`) is not stopped.

Read the address yourself as well.

## Permissions and privacy

| Permission | Why |
| --- | --- |
| `webNavigation` | To see the address a tab is about to open |
| `storage` | To remember, until Chrome closes, the addresses you chose to open anyway |
| `activeTab` | So the toolbar menu can say whether the open tab is a real site |

There are no host permissions: the extension cannot read or change the pages you visit, and it
loads nothing from the network.

## Add or change a site

Each entry in `extension/sites.js` has a name, a region (`hk` or `global`) and the domains its
owner signs people in on. The first domain is where "Go to the real site" leads, and its first
label is the name the checks look for. Names under six letters get no typo check, since short names
have too many honest neighbours.

## Layout

```
extension/   what Chrome loads: manifest, background worker, detector, warning page, menu
docs/        the project page (GitHub Pages)
tests/       the detector's test page
tools/       make_icons.py, which draws the toolbar icons
```

## Tests

The test page imports the detector as a module, so serve the folder over http rather than opening
the file:

```
python -m http.server 8000
```

Then open <http://localhost:8000/tests/detect.test.html>. The tab title reads `PASS 56` when every
case passes; a failing case is listed on the page.

## Icons

`python tools/make_icons.py` redraws `extension/icons/icon-16.png` to `icon-128.png`. It uses
only the standard library.

## History

RedirectGuard started as a 2023 CityU project. The first version, which showed a warning for a fixed
list of addresses (`g00gle.com`), is kept on the `legacy-v1` branch.

## Licence

MIT, see [LICENSE](LICENSE).
