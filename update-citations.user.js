// ==UserScript==
// @name         Update citations
// @namespace    https://buhrman.github.io/citation-predictor/
// @description  Add a button on Harry Buhrman's Scholar profile to import the annual chart into his citation forecast.
// @version      1.0.0
// @match        https://scholar.google.com/citations*
// @run-at       document-end
// @inject-into  content
// @grant        none
// @noframes
// ==/UserScript==

(() => {
  'use strict';
  const forecast = 'https://buhrman.github.io/citation-predictor/';
  const origin = new URL(forecast).origin;
  const author = 'wlOytxsAAAAJ';
  const byId = id => document.getElementById(id);
  function correctProfile() {
    const id = new URLSearchParams(location.search).get('user');
    const name = byId('gsc_prf_in')?.textContent.trim();
    return location.origin === 'https://scholar.google.com' && location.pathname === '/citations'
      && name === 'Harry Buhrman' && (!id || id === author);
  }
  if (self !== top || !correctProfile() || byId('hb-scholar-update')) return;

  const row = document.createElement('div');
  row.id = 'hb-scholar-update';
  row.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:12px 0 4px';
  const button = document.createElement('button');
  button.type = 'button';
  button.title = 'Send the annual citation counts to Harry Buhrman’s forecast';
  button.style.cssText = 'display:inline-flex;align-items:center;gap:8px;cursor:pointer;background:#185abc;color:white;border:1px solid #185abc;border-radius:6px;min-height:36px;padding:7px 14px;font:600 14px/20px Arial,sans-serif;box-shadow:0 1px 2px #0002;text-transform:none';
  const ns = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(ns, 'svg');
  icon.setAttribute('viewBox','0 0 24 24');
  icon.setAttribute('width','16');
  icon.setAttribute('height','16');
  icon.setAttribute('aria-hidden','true');
  const path = document.createElementNS(ns,'path');
  path.setAttribute('d','M20 5v5h-5M4 19v-5h5M4.6 9a8 8 0 0 1 15-1l.4 2M4 14l.4 2a8 8 0 0 0 15-1');
  path.setAttribute('fill','none');
  path.setAttribute('stroke','currentColor');
  path.setAttribute('stroke-width','2');
  path.setAttribute('stroke-linecap','round');
  path.setAttribute('stroke-linejoin','round');
  icon.append(path);
  button.append(icon, 'Update citations');
  const status = document.createElement('span');
  status.setAttribute('role','status');
  status.style.cssText='font:13px/1.4 Arial,sans-serif;color:inherit';
  row.append(button, status);
  (byId('gsc_prf_i') || byId('gsc_prf_inw') || byId('gsc_prf_in').parentElement).append(row);

  button.addEventListener('click', event => {
    if (!event.isTrusted || !correctProfile() || button.disabled) return;
    event.preventDefault();
    event.stopPropagation();
    const chart = byId('gsc_rsb_cit') || document;
    const values = selector => Array.from(chart.querySelectorAll(selector), el => el.textContent.replace(/[,\s]/g, ''));
    const years = values('.gsc_g_t'), counts = values('.gsc_g_al');
    if (years.length !== counts.length || !years.includes('2026') ||
        years.some((y,i) => y !== String(1993+i) || !/^\d+$/.test(counts[i]) || +counts[i] > 1e9)) {
      status.textContent = 'Could not read the full annual chart. Let it load and try again.';
      return;
    }
    const d = Object.fromEntries(years.map((year,i) => [year, Number(counts[i])]));
    // Only the annual counts cross to the predictor. No network request or account access.
    const show = () => { location.href = forecast + '#' + encodeURIComponent(JSON.stringify(d)); };
    const source = window.opener;
    if (!source || source.closed) return show();
    button.disabled = true;
    status.textContent = 'Updating…';
    function onReceipt(e) {
      if (e.origin !== origin || e.source !== source || e.data !== 'hb:received') return;
      clearTimeout(timer);
      removeEventListener('message',onReceipt);
      status.textContent = 'Forecast updated';
      button.disabled = false;
      window.close();
    }
    const timer = setTimeout(() => {
      removeEventListener('message',onReceipt);
      show();
    },2000);
    addEventListener('message',onReceipt);
    source.postMessage({type:'hb:counts', d}, origin);
  });
  addEventListener('pageshow', () => { button.disabled = false; status.textContent = ''; });
})();
