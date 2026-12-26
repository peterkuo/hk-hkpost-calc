# Hongkong Post Local Rate (`hk-hkpost-calc`)

**Live App**: https://peterkuo.github.io/hk-hkpost-calc/ · **Public Directory**: https://peterkuo.github.io/webApps/

A 100% client-side, offline-capable postage calculator for Hong Kong local mail (`HK` region only). Compares **Small Letter (P)**, **Large Letter (G)**, **Packet (E)**, and **EC-Get (易寄取)** rates by exact weight and sorted dimensions (`L × W × H`), highlighting thickness/weight cliffs and EC-Get savings.

> **Disclaimer**: For local estimation reference only — not official legal, tax, or financial advice. Incorporates Hongkong Post's 2025–2026 rates (including the **13 April 2026** local postage revision, optional pre-revision baseline comparison, +HK$15.5 Registered Mail fee, and EC-Get promotional rates through **31 Dec 2026**).

## Features

- **4-Service Instant Comparison**: Computes eligibility and exact HKD postage across Small Letter (≤5 mm, ≤50 g), Large Letter (≤20 mm, ≤500 g), Packet (L+W+H ≤900 mm, ≤2 kg), and EC-Get (iPostal Station / Post Office Counter up to 20 kg, or 7-Eleven pickup up to 2 kg).
- **Orientation-Independent Dimension Sorting**: Automatically sorts entered `L × W × H` (mm) so thickness (`≤5 mm / ≤20 mm`) and locker fit (`38 × 45 × 26 cm`) are never misclassified due to input order.
- **Quick Presets & Registered Mail Toggle**: One-tap presets (`DL Envelope`, `A4 Flat`, `Bubble Mailer`, `Parcel Box`), weight quick pills, and `+HK$15.5` Local Registered Mail toggle (showing when EC-Get is cheaper than Registered or Packet).
- **Pure SVG Threshold Gauge**: Visualizes item thickness and weight against official cutoff points (`5 mm`, `20 mm`, `260 mm`, `30 g`, `50 g`, `500 g`, `2 kg`, `20 kg`).
- **100% Local & Offline**: Preferences and last dimensions stay in browser `localStorage`. Zero uploads, zero runtime CDN dependencies.
- **Languages**: Supports Traditional Chinese (`zh-TW` / `zh-HK` / `zh-MO`) and English (`en`) UI per `(A)`-class region-specific Beta rules (`HK`).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/hk-hkpost-calc/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file copy (`offline.html`) that works offline without a server.

For iPhone and iPad, use Safari's Share menu and **Add to Home Screen**. For Android phones and tablets, open Chrome's menu and choose **Install** or **Add to Home screen**.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
