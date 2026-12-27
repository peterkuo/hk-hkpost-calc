# hk-hkpost-calc 接手紀錄

## 專案定位與地區標記
- **產品名稱**：香港郵政本地郵費與易寄取（Hongkong Post Local Rate）
- **Slug / Repo**：`hk-hkpost-calc` / `peterkuo/hk-hkpost-calc`
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`HK`**（公開清單 `webApps` 標記 `data-region="HK"`）。
- **語系政策**：Beta 期產品內文 UI 提供 `zh-TW`（支援 `zh-HK`/`zh-MO`/`zh-Hant`）＋ `en`（其餘首選語系回退 `en`）；`tools/directory-names.json` 已填齊全 18 語系簡短名稱並註明適用香港（HK）。
- **目前版本**：`v001 · Beta`（`version.js` 為 `v001`，頁首純文字低調顯示 `v001 · Beta by TaiOne`）。

## 預覽編號與離線單檔
- 執行 `node tools/icons.mjs` 產生圖示、`node tools/prepare-preview.mjs` 確認 `v001` 並建置 `offline.html`。
- `offline.html` 為零 CDN 單檔離線包，僅保留 `#moreApps`（`https://peterkuo.github.io/webApps/`）與 `#feedback`（`https://peterkuo.github.io/webApps/feedback/...`）外部白名單連結，含完整 MIT License。

## 本機預覽、測試與發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
共用庫品質閘門：
```sh
node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs hk-hkpost-calc --strict
node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs hk-hkpost-calc
```

## GitHub 儲存庫、Pages 與公開目錄狀態
- **本機狀態**：已完成 `git init -b main` 與乾淨本機提交（`v001 · Beta`），已登記至 `webapp-kit/catalog.local`。
- **待辦交接**：**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**（`peterkuo/hk-hkpost-calc`，Pages 正式網址預期 `https://peterkuo.github.io/hk-hkpost-calc/`，公開清單須標記 `data-region="HK"` 與 `Beta` 標籤）。

## 已測項目與結果
- `node tools/icons.mjs`：PASS（產出 `icons/app-180.png`、`192.png`、`512.png`）
- `node tools/prepare-preview.mjs`：PASS（`v001`，建置 `offline.html`）
- `node --test tools/verify.mjs`：PASS（19/19 單元與整合測試全數通過）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs hk-hkpost-calc --strict`：PASS（0 error, 0 warn）
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs hk-hkpost-calc`：PASS（5/5 gates）

## 免責與法規常數依據
- 主畫面結果區與「？」說明頁均明示「僅供本機試算參考，非正式法律／稅務／財務意見」。
- 常數依據：香港郵政 2025–2026 年度本地郵費（2026年4月13日生效：小型信件 $2.4/$3.5、大型信件 $4.3/$5.6/$8.2/$14.9、郵包 $5.9/$8.5/$15.8/$30.4/$48.4；另附 2026-04-13 前舊費率對照）、本地掛號費 +$15.5、易寄取推廣優惠至 2026-12-31（郵政局／智郵站 $10/$13/$20/$30/$45；7-Eleven 2 kg 內 $13；智郵櫃 38×45×26 cm）。

## 已知限制與下一步
- 本版屬 `Beta` 試作版，未含捲筒狀（Roll Form）獨立計算器與海外郵費。
- 由常駐「GH 發布員」接手單線建倉、推送、啟用 Pages 與投遞 `directory-queue`；日後轉正前補齊全 18 語系 UI 與 5 角色黑盒假人驗貨（Persona QA）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T20:23:52.225Z
- **GitHub 儲存庫**：https://github.com/peterkuo/hk-hkpost-calc（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/hk-hkpost-calc/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs hk-hkpost-calc --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
