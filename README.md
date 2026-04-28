# Amazon Subscribe & Save – Monthly Summary Overlay

A Tampermonkey userscript (and bookmarklet) that adds a floating panel to Amazon's **Manage Your Deliveries** page, showing all upcoming Subscribe & Save orders grouped by month with totals — plus a one-click export report you can email or save as PDF.

## Features

- **Delivery summary panel** — floats in the bottom-right corner of the page, showing every upcoming delivery grouped by month with subtotals
- **Per-item detail** — product name, price, S&S discount badge, and delivery frequency
- **Total savings** — shows how much you're saving across all deliveries
- **Export Report** — opens a clean, printable current-month summary with two options:
  - 🖨 **Print / Save as PDF** — for attaching to an email
  - 📋 **Copy as plain text** — paste directly into an email body
- **Auto-update** — Tampermonkey will notify you when a new version is available

## Install (Tampermonkey — recommended)

> Requires [Tampermonkey](https://www.tampermonkey.net/) for Chrome, Firefox, Edge, or Safari.

**One-click install:**

[![Install with Tampermonkey](https://img.shields.io/badge/Install-Tampermonkey-red?logo=tampermonkey)](https://raw.githubusercontent.com/rsivilli/amazon-subscribe-save-overlay/main/amazon-subscribe-save-overlay.user.js)

Click the badge above — Tampermonkey will show an install confirmation screen. Click **Install**.

Then navigate to your [Manage Your Deliveries](https://www.amazon.com/auto-deliveries/viewsubscriptions) page and the overlay will appear automatically.

## Install (Bookmarklet — no extension needed)

If you'd rather not use Tampermonkey, open `ss-overlay-bookmarklet.html` in your browser and drag the orange button to your bookmarks bar. Click it whenever you're on the Manage Your Deliveries page.

## Usage

1. Go to [amazon.com/auto-deliveries/viewsubscriptions](https://www.amazon.com/auto-deliveries/viewsubscriptions)
2. Make sure you're on the **DELIVERIES** tab
3. The overlay appears automatically in the bottom-right corner
4. Click any month header to expand/collapse its item list
5. Click **📧 Export Report** to open a current-month summary you can email

## Compatibility

Tested on Amazon US (`amazon.com`). The script targets the `/auto-deliveries/` page layout introduced in 2025–2026. If Amazon updates their page structure, open an [issue](https://github.com/rsivilli/amazon-subscribe-save-overlay/issues).

## License

MIT
