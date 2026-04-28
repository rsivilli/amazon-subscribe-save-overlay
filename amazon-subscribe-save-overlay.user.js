// ==UserScript==
// @name         Amazon Subscribe & Save – Monthly Summary Overlay
// @namespace    https://github.com/rsivilli/amazon-subscribe-save-overlay
// @version      2.1
// @description  Floating overlay on Amazon's "Manage Your Deliveries" page showing upcoming deliveries grouped by month with totals. Includes a one-click export report for emailing.
// @author       rsivilli
// @license      MIT
// @match        https://www.amazon.com/auto-deliveries/*
// @match        https://www.amazon.com/gp/subscribe-and-save/*
// @updateURL    https://raw.githubusercontent.com/rsivilli/amazon-subscribe-save-overlay/main/amazon-subscribe-save-overlay.user.js
// @downloadURL  https://raw.githubusercontent.com/rsivilli/amazon-subscribe-save-overlay/main/amazon-subscribe-save-overlay.user.js
// @homepageURL  https://github.com/rsivilli/amazon-subscribe-save-overlay
// @supportURL   https://github.com/rsivilli/amazon-subscribe-save-overlay/issues
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  // ── Helpers ──────────────────────────────────────────────────────────────

  function parsePrice(text) {
    if (!text) return null;
    const m = text.match(/\$?([\d,]+\.?\d*)/);
    return m ? parseFloat(m[1].replace(',', '')) : null;
  }

  function inferYear(shortDate) {
    const now = new Date();
    const attempt = new Date(`${shortDate}, ${now.getFullYear()}`);
    if (isNaN(attempt)) return now.getFullYear();
    return attempt < now ? now.getFullYear() + 1 : now.getFullYear();
  }

  function monthKey(dateText) {
    const year = inferYear(dateText);
    const d = new Date(`${dateText}, ${year}`);
    if (!isNaN(d)) return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return dateText;
  }

  function friendlyMonth(key) {
    const [y, m] = key.split('-');
    if (!m) return key;
    return new Date(parseInt(y), parseInt(m) - 1, 1).toLocaleString('default', { month: 'long', year: 'numeric' });
  }

  // ── Data extraction ───────────────────────────────────────────────────────

  function scrapeDeliveries() {
    const deliveries = {};
    document.querySelectorAll('.delivery-card').forEach(card => {
      const dateEl = card.querySelector('h2.delivery-header-message');
      if (!dateEl) return;
      const rawDate = dateEl.textContent.trim();
      const key = monthKey(rawDate);
      if (!deliveries[key]) deliveries[key] = { label: friendlyMonth(key), rawDate, items: [], total: 0, savings: 0 };
      const savingsEl = card.querySelector('.delivery-savings-message');
      deliveries[key].savings += parsePrice(savingsEl ? savingsEl.textContent : '') || 0;
      card.querySelectorAll('.subscription-hover-state-container').forEach(sub => {
        const nameEl  = sub.querySelector('.subscription-product-title');
        const priceEl = sub.querySelector('.subscription-price');
        const discEl  = sub.querySelector('.subscription-discount-message');
        const freqEl  = sub.querySelector('.consumption-pattern-ingress-text');
        const name    = nameEl ? nameEl.textContent.trim().replace(/\s+/g, ' ') : 'Unknown item';
        const price   = parsePrice(priceEl ? priceEl.textContent : '');
        deliveries[key].items.push({
          name, price,
          discount: discEl ? discEl.textContent.trim() : '',
          frequency: freqEl ? freqEl.textContent.trim() : ''
        });
        if (price !== null) deliveries[key].total += price;
      });
    });
    return deliveries;
  }

  // ── Export report ─────────────────────────────────────────────────────────

  function openReport(deliveries) {
    const now        = new Date();
    const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    // Filter to current month only; fall back to nearest future month if nothing this month
    const allMonths  = Object.keys(deliveries).sort();
    const months     = allMonths.filter(k => k === currentKey).length
      ? [currentKey]
      : allMonths.slice(0, 1);  // fallback: show next upcoming month

    const grand    = months.reduce((s, k) => s + (deliveries[k] ? deliveries[k].total : 0), 0);
    const hasTBD   = months.some(k => deliveries[k] && deliveries[k].items.some(i => i.price === null));
    const totalSav = months.reduce((s, k) => s + (deliveries[k] ? deliveries[k].savings : 0), 0);
    const nowLabel = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

    if (!months.length || !deliveries[months[0]]) {
      alert('No delivery data found for this month.');
      return;
    }

    // Build table rows for each month
    const monthSections = months.map(key => {
      const m = deliveries[key];
      if (!m) return '';
      const rows = m.items.map(item => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #eee;">${item.name}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #eee;color:#555;font-size:12px;">${item.frequency}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #eee;color:#007600;font-size:12px;">${item.discount}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:right;font-weight:600;color:#B12704;">
            ${item.price !== null ? '$' + item.price.toFixed(2) : '<em style="color:#aaa;font-weight:normal;">TBD</em>'}
          </td>
        </tr>`).join('');

      const savRow = m.savings > 0 ? `
        <tr style="background:#f6fdf6;">
          <td colspan="3" style="padding:6px 12px;font-size:12px;color:#007600;">
            ✓ Estimated S&amp;S discount on this delivery
          </td>
          <td style="padding:6px 12px;text-align:right;font-size:12px;color:#007600;font-weight:600;">
            −$${m.savings.toFixed(2)}
          </td>
        </tr>` : '';

      const hasUnknown = m.items.some(i => i.price === null);
      return `
        <div style="margin-bottom:28px;">
          <div style="background:#232f3e;color:#fff;padding:10px 14px;border-radius:6px 6px 0 0;
                      display:flex;justify-content:space-between;align-items:center;">
            <span style="font-weight:700;font-size:15px;">📅 ${m.label}</span>
            <span style="font-size:15px;font-weight:700;color:#FF9900;">
              $${m.total.toFixed(2)}${hasUnknown ? '+' : ''}
            </span>
          </div>
          <div style="background:#f5f5f5;padding:5px 14px;font-size:12px;color:#555;
                      border:1px solid #ddd;border-top:none;">
            Delivery date: <strong>${m.rawDate}</strong>
          </div>
          <table style="width:100%;border-collapse:collapse;border:1px solid #ddd;border-top:none;background:#fff;">
            <thead>
              <tr style="background:#f0f0f0;">
                <th style="padding:7px 12px;text-align:left;font-size:12px;color:#555;font-weight:600;">Item</th>
                <th style="padding:7px 12px;text-align:left;font-size:12px;color:#555;font-weight:600;">Frequency</th>
                <th style="padding:7px 12px;text-align:left;font-size:12px;color:#555;font-weight:600;">Discount</th>
                <th style="padding:7px 12px;text-align:right;font-size:12px;color:#555;font-weight:600;">Price</th>
              </tr>
            </thead>
            <tbody>${rows}${savRow}</tbody>
          </table>
        </div>`;
    }).join('');

    const monthName = deliveries[months[0]].label;
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Amazon S&amp;S – ${monthName} Order Summary</title>
  <style>
    @media print {
      .no-print { display: none !important; }
      body { margin: 0; }
    }
    body { font-family: Arial, sans-serif; color: #333; max-width: 700px; margin: 30px auto; padding: 0 20px; }
    h1 { color: #232f3e; margin-bottom: 4px; }
    .subtitle { color: #777; font-size: 13px; margin-bottom: 24px; }
    .total-box {
      background: #232f3e; color: #fff; border-radius: 8px;
      padding: 16px 20px; margin-bottom: 28px;
      display: flex; justify-content: space-between; align-items: center;
    }
    .total-box .label { font-size: 14px; }
    .total-box .amount { font-size: 26px; font-weight: 700; color: #FF9900; }
    .savings-note { font-size: 12px; color: #90EE90; margin-top: 4px; }
    .tbd-note { font-size: 12px; color: #aaa; margin-top: 4px; }
    .action-bar { margin-bottom: 24px; }
    .btn {
      display: inline-block; padding: 9px 18px; border-radius: 5px;
      font-size: 13px; font-weight: 600; cursor: pointer; border: none;
      margin-right: 8px;
    }
    .btn-print { background: #232f3e; color: #fff; }
    .btn-copy  { background: #FF9900; color: #111; }
    .footer { margin-top: 30px; font-size: 11px; color: #aaa; border-top: 1px solid #eee; padding-top: 12px; }
  </style>
</head>
<body>
  <h1>📦 Subscribe &amp; Save – ${monthName}</h1>
  <p class="subtitle">Generated ${nowLabel} &nbsp;·&nbsp; Source: Amazon Manage Your Deliveries</p>

  <div class="total-box">
    <div>
      <div class="label">${monthName} order total</div>
      ${totalSav > 0 ? `<div class="savings-note">You're saving $${totalSav.toFixed(2)} with Subscribe &amp; Save discounts</div>` : ''}
      ${hasTBD ? '<div class="tbd-note">* Price not yet confirmed by Amazon (marked TBD)</div>' : ''}
    </div>
    <div class="amount">$${grand.toFixed(2)}${hasTBD ? '+' : ''}</div>
  </div>

  <div class="action-bar no-print">
    <button class="btn btn-print" onclick="window.print()">🖨 Print / Save as PDF</button>
    <button class="btn btn-copy" onclick="copyReport()">📋 Copy as plain text</button>
  </div>

  ${monthSections}

  <div class="footer">
    This report was generated by the Amazon S&amp;S Overlay bookmarklet.
    Prices reflect Subscribe &amp; Save rates and may change before delivery.
  </div>

  <script>
    function copyReport() {
      const m = ${JSON.stringify(deliveries[months[0]])};
      const lines = [
        'Amazon Subscribe & Save – ${monthName}',
        'Generated: ${nowLabel}',
        '',
        'ORDER TOTAL: $${grand.toFixed(2)}${hasTBD ? '+' : ''}',
        ${totalSav > 0 ? `'Estimated S&S savings: -$${totalSav.toFixed(2)}',` : ''}
        'Delivery date: ${deliveries[months[0]].rawDate}',
        '',
        'ITEMS:',
        ...m.items.map(i =>
          '  • ' + i.name + ' — ' + (i.price !== null ? '$' + i.price.toFixed(2) : 'TBD') + (i.discount ? ' (' + i.discount + ')' : '')
        ),
        '',
        'Prices reflect Subscribe & Save rates and may change before delivery.'
      ];
      navigator.clipboard.writeText(lines.join('\\n')).then(() => {
        const btn = document.querySelector('.btn-copy');
        btn.textContent = '✓ Copied!';
        setTimeout(() => btn.textContent = '📋 Copy as plain text', 2000);
      });
    }
  </script>
</body>
</html>`;

    const win = window.open('', '_blank');
    win.document.write(html);
    win.document.close();
  }

  // ── UI ────────────────────────────────────────────────────────────────────

  const COLORS = {
    header: '#232f3e', headerText: '#fff', accent: '#FF9900',
    price: '#B12704', monthBg: '#e8f4fd', savings: '#007600',
    bg: '#fff', border: '#ddd', muted: '#888', banner: '#f0f2f2',
  };

  function buildOverlay() {
    const deliveries = scrapeDeliveries();
    const months     = Object.keys(deliveries).sort();
    const grand      = months.reduce((s, k) => s + deliveries[k].total, 0);
    const hasTBD     = months.some(k => deliveries[k].items.some(i => i.price === null));
    const totalSav   = months.reduce((s, k) => s + deliveries[k].savings, 0);

    const old = document.getElementById('ss-overlay-root');
    const wasCollapsed = old ? old.dataset.collapsed === 'true' : false;
    if (old) old.remove();

    const root = document.createElement('div');
    root.id = 'ss-overlay-root';
    root.dataset.collapsed = String(wasCollapsed);
    root.style.cssText = `
      position:fixed;bottom:24px;right:24px;z-index:99999;
      font-family:"Amazon Ember",Arial,sans-serif;font-size:13px;
      width:330px;max-height:80vh;display:flex;flex-direction:column;
      box-shadow:0 4px 24px rgba(0,0,0,.28);border-radius:10px;overflow:hidden;`;

    // Header
    const header = document.createElement('div');
    header.style.cssText = `background:${COLORS.header};color:${COLORS.headerText};padding:10px 14px;
      display:flex;justify-content:space-between;align-items:center;
      cursor:pointer;user-select:none;flex-shrink:0;`;
    header.innerHTML = `<span style="font-weight:700;font-size:14px;">
        <span style="color:${COLORS.accent};">📦</span> Subscribe &amp; Save</span>
      <span id="ss-toggle-icon" style="font-size:16px;">${wasCollapsed ? '▸' : '▾'}</span>`;

    // Body
    const body = document.createElement('div');
    body.style.cssText = `background:${COLORS.bg};overflow-y:auto;max-height:68vh;flex-shrink:1;
      display:${wasCollapsed ? 'none' : 'block'};`;

    if (months.length === 0 || months.every(k => !deliveries[k].items.length)) {
      body.innerHTML = `<div style="padding:16px;color:#555;text-align:center;line-height:1.5;">
        No subscription data found.<br>
        <small>Visit your <a href="https://www.amazon.com/auto-deliveries/viewsubscriptions"
          style="color:#007185;">Manage Your Deliveries</a> page, then click ⟳.</small></div>`;
    } else {
      // Grand total banner
      const banner = document.createElement('div');
      banner.style.cssText = `background:${COLORS.banner};padding:10px 14px;border-bottom:1px solid ${COLORS.border};
        display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;`;
      banner.innerHTML = `<span style="font-weight:700;color:#0F1111;">Total across all deliveries</span>
        <span style="font-weight:700;color:${COLORS.price};font-size:15px;">$${grand.toFixed(2)}${hasTBD ? '+' : ''}</span>
        ${totalSav > 0 ? `<div style="width:100%;margin-top:4px;font-size:11px;color:${COLORS.savings};">
          Saving $${totalSav.toFixed(2)} with S&amp;S discounts</div>` : ''}`;
      body.appendChild(banner);

      months.forEach(key => {
        const m      = deliveries[key];
        const hasU   = m.items.some(i => i.price === null);
        if (!m.items.length) return;

        const mHeader = document.createElement('div');
        mHeader.style.cssText = `padding:8px 14px;background:${COLORS.monthBg};display:flex;
          justify-content:space-between;align-items:center;cursor:pointer;
          border-bottom:1px solid #c8d8e8;font-weight:600;color:#0F1111;user-select:none;`;
        mHeader.innerHTML = `<span>📅 ${m.label}</span>
          <span style="color:${COLORS.price};">$${m.total.toFixed(2)}${hasU ? '+' : ''}
            <span class="m-arrow" style="font-size:11px;color:#555;margin-left:4px;">▾</span></span>`;

        const mMeta = document.createElement('div');
        mMeta.style.cssText = `padding:4px 14px 4px 20px;background:#f5faff;
          border-bottom:1px solid #e0e8f0;font-size:11px;color:#555;
          display:flex;justify-content:space-between;`;
        mMeta.innerHTML = `<span>Delivery: <strong>${m.rawDate}</strong></span>
          ${m.savings > 0 ? `<span style="color:${COLORS.savings};">Saving $${m.savings.toFixed(2)}</span>` : ''}`;

        const mItems = document.createElement('div');
        m.items.forEach(item => {
          const row = document.createElement('div');
          row.style.cssText = `padding:7px 14px 7px 20px;border-bottom:1px solid #f0f0f0;
            display:flex;justify-content:space-between;align-items:flex-start;`;
          const pTxt  = item.price !== null
            ? `<span style="color:${COLORS.price};font-weight:600;">$${item.price.toFixed(2)}</span>`
            : `<span style="color:#aaa;font-style:italic;font-size:11px;">TBD</span>`;
          const disc  = item.discount
            ? `<span style="display:inline-block;background:#e7f5e8;color:${COLORS.savings};
                border-radius:3px;padding:1px 4px;font-size:10px;margin-top:2px;">${item.discount}</span>` : '';
          const freq  = item.frequency
            ? `<div style="font-size:10px;color:${COLORS.muted};margin-top:2px;">${item.frequency}</div>` : '';
          row.innerHTML = `<div style="flex:1;margin-right:8px;line-height:1.4;">
              <div>${item.name}</div>${disc}${freq}</div>
            <div style="flex-shrink:0;text-align:right;padding-top:2px;">${pTxt}</div>`;
          mItems.appendChild(row);
        });

        mHeader.addEventListener('click', () => {
          const arrow = mHeader.querySelector('.m-arrow');
          const open  = mItems.style.display !== 'none';
          mItems.style.display = open ? 'none' : 'block';
          mMeta.style.display  = open ? 'none' : 'block';
          arrow.textContent    = open ? '▸' : '▾';
        });

        body.appendChild(mHeader);
        body.appendChild(mMeta);
        body.appendChild(mItems);
      });
    }

    // Footer
    const footer = document.createElement('div');
    footer.style.cssText = `background:#f7f7f7;padding:6px 14px;border-top:1px solid ${COLORS.border};
      display:${wasCollapsed ? 'none' : 'flex'};justify-content:space-between;align-items:center;flex-shrink:0;`;
    footer.innerHTML = `
      <button id="ss-export-btn" style="background:#232f3e;color:#fff;border:none;border-radius:4px;
        cursor:pointer;font-size:11px;padding:4px 9px;">📧 Export Report</button>
      <button id="ss-refresh-btn" style="background:none;border:1px solid #d5d9d9;border-radius:4px;
        cursor:pointer;font-size:11px;padding:3px 8px;color:#0F1111;">⟳ Refresh</button>`;

    root.appendChild(header);
    root.appendChild(body);
    root.appendChild(footer);
    document.body.appendChild(root);

    // Toggle collapse
    let collapsed = wasCollapsed;
    header.addEventListener('click', () => {
      collapsed = !collapsed;
      body.style.display   = collapsed ? 'none' : 'block';
      footer.style.display = collapsed ? 'none' : 'flex';
      document.getElementById('ss-toggle-icon').textContent = collapsed ? '▸' : '▾';
      root.dataset.collapsed = String(collapsed);
    });

    document.getElementById('ss-refresh-btn').addEventListener('click', e => {
      e.stopPropagation();
      buildOverlay();
    });

    document.getElementById('ss-export-btn').addEventListener('click', e => {
      e.stopPropagation();
      openReport(deliveries);
    });
  }

  // ── Init ──────────────────────────────────────────────────────────────────

  function init() {
    buildOverlay();
    setTimeout(buildOverlay, 2000);
    setTimeout(buildOverlay, 5000);
    const observer = new MutationObserver(() => {
      clearTimeout(window._ssRebuildTimer);
      window._ssRebuildTimer = setTimeout(buildOverlay, 1200);
    });
    observer.observe(document.body, { childList: true, subtree: false });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
