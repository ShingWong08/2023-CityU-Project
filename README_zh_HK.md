<div align="center">

<img src="docs/favicon.svg" alt="RedirectGuard" width="128">

# RedirectGuard

Chrome 擴充功能，攔截 31 個香港人常用登入網站的仿冒網址，例如 `hsbc.com.hk.verify-now.top` 或 `paypal.co`，並帶你到真正的網站。所有檢查都在你的電腦上完成。

[English](README.md) · **繁體中文（香港）**

[![下載](https://img.shields.io/badge/%E4%B8%8B%E8%BC%89-9FC7B8?style=for-the-badge)](https://github.com/ShingWong08/2023-CityU-Project/archive/refs/heads/main.zip)
[![介紹頁](https://img.shields.io/badge/%E4%BB%8B%E7%B4%B9%E9%A0%81-C6D3DF?style=for-the-badge)](https://shingwong08.github.io/2023-CityU-Project/)
[![MIT 授權](https://img.shields.io/badge/MIT%20%E6%8E%88%E6%AC%8A-E3E2DA?style=for-the-badge)](LICENSE)
[![Chrome 126+](https://img.shields.io/badge/Chrome%20126%2B-EE9A88?style=for-the-badge)](#安裝)

[安裝](#安裝) · [使用](#使用) · [運作原理](#運作原理) · [開發](#開發)

</div>

## 功能

- **在頁面載入前攔截 31 個登入網站的仿冒版本。** 香港 14 個（滙豐、恒生銀行、中國銀行（香港）、東亞銀行、花旗銀行、八達通、支付寶香港、香港郵政、易通行、守網者、HKTVmall、Carousell、國泰航空、香港城市大學），另有 Google、Apple、PayPal、WhatsApp 等 17 個國際網站。完整名單和每個真網域見 [`extension/sites.js`](extension/sites.js)。
- **每個網址都經過五項檢查**：真網址被放在另一個網址的開頭（`hsbc.com.hk.verify-now.top`）、用其他文字的字母、數字或字母組合冒充英文字母（含西里爾字母 а 的 `аpple.com`、`g00gle.com`、`arnazon.com`）、差一兩個字元（`faceboook.com`）、真名稱放進別人的網址（`paypal.com-secure.net`），以及名稱正確但結尾錯誤（`paypal.co`）。
- **警告頁標出分別。** 被攔截的網址和真網址以等寬字體上下並列：錯的字元加底線，正確的字寫在上方；多出的字元以刪除線劃走；缺少字元的位置以插入號標示。螢幕閱讀器會讀出完整網址。
- **三個選擇**：前往真網站、返回上一頁（連結開了新分頁時，改為關閉分頁），或照樣打開。選擇照樣打開後，該網址在 Chrome 關閉前都會放行。
- **短網址檢查兩次。** bit.ly 一類短網址要等伺服器轉址後才知道目的地，所以頁面開始載入時會再檢查一次。
- **工具列選單列出真網址。** 選單會說明目前分頁是否其中一個真網站，可以撤回「照樣打開」，並把所有受保護的網站列成連結，香港網站排先。收到訊息裏的連結時，可以改用這些連結。
- **資料不會離開電腦。** 只要三項權限，沒有網站存取權限：它無法讀取你瀏覽的頁面，也不會從網絡載入任何東西，連字體都不會。
- **開源**，以 MIT 授權發佈。

## 安裝

RedirectGuard 沒有上架 Chrome 線上應用程式商店，要由 Chrome 從資料夾載入。

> [!NOTE]
> 目前沒有打包好的版本。請把整個項目下載成 zip，擴充功能就是裏面的 `extension` 資料夾。

| 要求 | 原因 |
| --- | --- |
| 電腦版 Chrome 126 或以上 | 偵測程式用到 Chrome 126 才加入的 `URL.parse`。Android 和 iOS 版 Chrome 不能執行擴充功能。 |
| 在 `chrome://extensions` 開啟開發人員模式 | Chrome 只會在開發人員模式下從資料夾載入擴充功能。 |

Edge、Brave 等其他 Chromium 瀏覽器也能載入未封裝的擴充功能，但 RedirectGuard 未在這些瀏覽器上測試過。

**首次安裝**

1. 下載 [zip](https://github.com/ShingWong08/2023-CityU-Project/archive/refs/heads/main.zip)，解壓縮到你平常存放檔案的地方。
2. 打開 `chrome://extensions`，開啟右上角的**開發人員模式**（Developer mode）。
3. 按**載入未封裝項目**（Load unpacked），選擇 `extension` 資料夾。
4. 打開工具列的拼圖圖示選單，把 RedirectGuard 固定在工具列，按鈕就會一直顯示。

**更新**

重新下載 zip，用新檔案取代你載入的資料夾裏的檔案，然後在 `chrome://extensions` 按 RedirectGuard 卡片上的重新載入圖示。

## 使用

擴充功能的介面是英文，以下引號內的文字是畫面上實際顯示的字。

**頁面被攔截時**，分頁會顯示 `This is not hsbc.com.hk`（或被仿冒的網站），兩個網址的分別，以及一兩句說明它發現的手法。然後可以：

- **Go to hsbc.com.hk**：打開真網站。
- **Go back**：返回原本的頁面。
- **Open … anyway**：打開被攔截的網址，並在 Chrome 關閉前放行。

**工具列按鈕**會說明目前分頁的情況：

| 分頁所在 | 選單顯示 |
| --- | --- |
| 31 個真網站之一 | `This is the real HSBC Hong Kong` |
| 你選擇照樣打開的網址 | `You let verify-now.top through`，並有 **Stop letting it through** 按鈕：按下後分頁重新載入，網址會再被攔截 |
| 其他網址 | `example.com is not one RedirectGuard watches` |

> [!WARNING]
> RedirectGuard 只認識 `sites.js` 裏的 31 個網站，其他網站的仿冒版本會照常打開。名稱相同但用國家結尾的網址會放行（`google.de`、`amazon.co.jp`），因為不少真網站都用這類網址。它只檢查網址，不檢查頁面內容，所以用無關網址模仿銀行外觀的頁面不會被攔截。請自己也看清楚網址。

## 運作原理

背景程序監聽 `chrome.webNavigation`：`onBeforeNavigate` 檢查分頁即將打開的每個頁面，`onCommitted` 檢查短網址轉址後的網址。只檢查分頁的主頁面，不檢查頁面內的框架（frame）。網址符合時，分頁會轉到 `warning.html`，並在查詢字串附上原本的網址。

[`extension/detect.js`](extension/detect.js) 把網址按點拆成多段，找出擁有者註冊的部分（`hsbc.com.hk.verify-now.top` 中的 `verify-now.top`；`.com.hk` 一類結尾則取兩段），再和每個網站的第一個網域比較：

| 檢查 | 被攔截 | 真網站 | 判斷方法 |
| --- | --- | --- | --- |
| 開頭 | `hsbc.com.hk.verify-now.top` | `hsbc.com.hk` | 網址以真網域加一點開頭。 |
| 相似字母 | `аpple.com`、`g00gle.com`、`arnazon.com` | `apple.com`、`google.com`、`amazon.com` | 先解碼 `xn--` 開頭的部分，再把外形相似的字母統一：西里爾、希臘和亞美尼亞字母中的相似字，`0` 當 `o`、`1` 當 `l`、`rn` 當 `m`、`vv` 當 `w`。 |
| 錯字 | `faceboook.com`、`linkedln.com` | `facebook.com`、`linkedin.com` | 統一字母後計算編輯距離：少於 6 個字母的名稱不容許差異，6 個字母起容許 1 個，10 個字母起容許 2 個。 |
| 借用名稱 | `paypal.com-secure.net`、`hsbc-secure-login.com` | `paypal.com`、`hsbc.com.hk` | 名稱在網址中以完整的詞出現，或與 `login`、`secure`、`verify` 等誘餌字詞連在一起。 |
| 結尾 | `paypal.co`、`hktvmall.shop` | `paypal.com`、`hktvmall.com` | 名稱相同但用通用結尾。國家結尾會放行，`.co`、`.cm`、`.om` 除外，因為它們常是 `.com` 的打錯。 |

選擇照樣打開的網址存在 `chrome.storage.session`，Chrome 關閉時會清除。

## 開發

不用建置：Chrome 直接載入 `extension/`。測試頁和介紹頁會載入 JavaScript 模組，而瀏覽器不准經 `file://` 載入模組，所以要先用本機伺服器提供整個資料夾：

```powershell
git clone https://github.com/ShingWong08/2023-CityU-Project.git
cd 2023-CityU-Project
python -m http.server 8000
```

| 工作 | 方法 | 結果 |
| --- | --- | --- |
| 偵測測試 | 打開 `http://localhost:8000/tests/detect.test.html` | 分頁標題顯示 `PASS 56`；失敗的案例會列在頁面上。 |
| 介紹頁 | 打開 `http://localhost:8000/docs/` | 即 GitHub Pages 從 `docs/` 提供的頁面。 |
| 工具列圖示 | `python tools/make_icons.py` | 產生 `extension/icons/icon-16.png` 至 `icon-128.png`，只用 Python 標準庫。 |

**新增或修改網站**：編輯 [`extension/sites.js`](extension/sites.js)。每項包括名稱、地區（`hk` 或 `global`）和擁有者用來讓人登入的網域。第一個網域是「前往真網站」的目的地，它的第一段就是檢查時比對的名稱。請列出擁有者所有用作登入的網域（例如 Microsoft 的 `microsoftonline.com`），否則真網站也會觸發警告。改動後在測試頁加一個對應的案例。

```
extension/   Chrome 載入的部分：manifest、背景程序、偵測程式、警告頁、工具列選單
docs/        介紹頁，由 GitHub Pages 提供
tests/       偵測程式的測試頁
tools/       make_icons.py，用來繪畫工具列圖示
```

## 支援

錯誤和漏網的網址請到 [GitHub Issues](https://github.com/ShingWong08/2023-CityU-Project/issues) 回報。網址被錯誤攔截，或應該攔截卻沒有攔截時，請附上完整網址，以及你認為它應否對應的網站。

<a href="https://star-history.com/#ShingWong08/2023-CityU-Project&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=ShingWong08/2023-CityU-Project&type=Date&theme=dark">
    <img alt="Star history" src="https://api.star-history.com/svg?repos=ShingWong08/2023-CityU-Project&type=Date" width="640">
  </picture>
</a>

## 歷史

RedirectGuard 源自 2023 年的香港城市大學（CityU）項目。第一版只會對一個固定網址（`g00gle.com`）顯示警告，保存在 [`legacy-v1`](https://github.com/ShingWong08/2023-CityU-Project/tree/legacy-v1) 分支。

## 授權

RedirectGuard 以 [MIT 授權](LICENSE)發佈。介紹頁從 Google Fonts 載入 Reddit Sans 和 JetBrains Mono，兩款字體都採用 SIL Open Font License；擴充功能本身使用電腦內建的字體。
