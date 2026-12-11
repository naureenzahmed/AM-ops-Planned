// Activity mapping page: pivot table, then a dashboard of US states (one box
// each) for a chosen period, then case types. The period is picked with the
// 30/90/180/360 days and YTD buttons, or with From/To dates. Clicking a state
// box expands it. States added with "Add a state" are kept in this browser.

import { caseTypesView } from './case-types.js';
import { pivotView, bindPivot } from './pivot.js';
import { US_STATES, BASE_STATES, activitiesFor } from './states-data.js';
import { bindDateRange, presetRange, rangeLabel } from './date-range.js';

const STORE_KEY = 'revops.addedStates';

function loadAdded() {
  try {
    const list = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
    return Array.isArray(list) ? list.filter((n) => US_STATES.includes(n)) : [];
  } catch { return []; }
}
function saveAdded(list) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch { /* storage off: keep for this visit only */ }
}

let added = loadAdded();
let openName = null;               // the state box that is expanded, if any
let range = presetRange('30');     // the period the boxes show

const money = (v) => '$' + (v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1000 ? Math.round(v / 1000) + 'k' : Math.round(v));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

const stateNames = () => [...BASE_STATES.map(([s]) => s), ...added];

// Activities for a state inside the chosen period.
const inRange = (state) => activitiesFor(state).filter((a) => a.date >= range.from && a.date <= range.to);

function statsFor(name) {
  const recs = inRange(name);
  return {
    name,
    recs,
    custom: added.includes(name),
    accounts: new Set(recs.map((r) => r.account)).size,
    activities: recs.length,
    pipeline: recs.reduce((a, r) => a + r.pipeline, 0),
  };
}

function topOf(recs, field, n = 3) {
  const counts = new Map();
  for (const r of recs) counts.set(r[field], (counts.get(r[field]) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, n);
}

function detailHtml(st) {
  const id = `st-detail-${slug(st.name)}`;
  if (!st.recs.length) return `<div class="ind-detail" id="${id}"><p class="ind-empty">No activity in ${esc(st.name)} for this period.</p></div>`;
  const total = st.recs.length;
  const list = (title, field) => `
    <div class="ind-col">
      <h4>${title}</h4>
      <ul>${topOf(st.recs, field).map(([k, c]) => `
        <li><span>${esc(k)}</span><span class="ind-n">${c}<small> · ${Math.round((c / total) * 100)}%</small></span></li>`).join('')}
      </ul>
    </div>`;
  return `
    <div class="ind-detail" id="${id}">
      <div class="ind-cols">
        ${list('Top industries', 'industry')}
        ${list('Top case types', 'caseType')}
        ${list('Activity types', 'activityType')}
        ${list('Most active reps', 'rep')}
      </div>
    </div>`;
}

function boxHtml(st, maxActivities) {
  const share = maxActivities ? Math.round((st.activities / maxActivities) * 100) : 0;
  const open = openName === st.name;
  return `
    <article class="ind-box${open ? ' open' : ''}" data-ind="${esc(st.name)}">
      <div class="ind-top">
        <h3><button class="ind-expand" type="button" aria-expanded="${open}" aria-controls="st-detail-${slug(st.name)}">${esc(st.name)}<span class="ind-chev" aria-hidden="true"></span></button></h3>
        ${st.custom ? `<button class="ind-remove" type="button" data-name="${esc(st.name)}" aria-label="Remove ${esc(st.name)}" title="Remove">×</button>` : ''}
      </div>
      <dl class="ind-stats">
        <div><dt>Accounts</dt><dd>${st.accounts}</dd></div>
        <div><dt>Activities</dt><dd>${st.activities.toLocaleString('en-US')}</dd></div>
        <div><dt>Pipeline added</dt><dd>${money(st.pipeline)}</dd></div>
      </dl>
      <div class="ind-meter" title="Activities compared with the busiest state">
        <span style="width:${share}%"></span>
      </div>
      <p class="ind-foot">${st.activities ? `${share}% of busiest state` : 'No activity in this period'}</p>
      ${open ? detailHtml(st) : ''}
    </article>`;
}

function gridHtml() {
  const list = stateNames().map(statsFor);
  const max = Math.max(0, ...list.map((s) => s.activities));
  return list.map((s) => boxHtml(s, max)).join('');
}

const subHtml = () => `Accounts, activities and pipeline added by state, ${esc(rangeLabel(range))}`;

// Header action for the page title row (the title itself comes from app.js).
export const ADD_STATE_BUTTON = `
      <button class="btn btn-primary add-ind" type="button">
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>
        Add a state
      </button>`;

export function activityView() {
  return `
    ${pivotView()}

    <section class="card ind-card" aria-labelledby="st-title">
      <div class="card-head">
        <div>
          <h2 id="st-title">States</h2>
          <p class="sub st-sub">${subHtml()}</p>
        </div>
      </div>
      <div class="st-range"></div>
      <div class="ind-grid">${gridHtml()}</div>
      <p class="note">Sample data. These numbers are hypothetical.</p>
    </section>

    ${caseTypesView()}

    <dialog class="ind-dialog">
      <form method="dialog" class="ind-form">
        <h2>Add a state</h2>
        <label for="ind-name">State</label>
        <select id="ind-name" name="name" required></select>
        <p class="form-error" hidden></p>
        <div class="form-actions">
          <button class="btn" type="button" value="cancel">Cancel</button>
          <button class="btn btn-primary" type="submit" value="add">Add state</button>
        </div>
      </form>
    </dialog>`;
}

export function bindActivity(root) {
  bindPivot(root);
  const grid = root.querySelector('.ind-grid');
  if (!grid) return;
  const sub = root.querySelector('.st-sub');
  const dialog = root.querySelector('.ind-dialog');
  const form = dialog.querySelector('form');
  const select = dialog.querySelector('#ind-name');
  const error = dialog.querySelector('.form-error');
  const redraw = () => { grid.innerHTML = gridHtml(); sub.innerHTML = subHtml(); };

  bindDateRange(root.querySelector('.st-range'), {
    get: () => range,
    set: (r) => { range = r; redraw(); },
  });

  root.querySelector('.add-ind').addEventListener('click', () => {
    const free = US_STATES.filter((s) => !stateNames().includes(s));
    select.innerHTML = `<option value="">Choose a state…</option>${free.map((s) => `<option>${esc(s)}</option>`).join('')}`;
    error.hidden = true;
    dialog.showModal();
    select.focus();
  });
  dialog.querySelector('button[value="cancel"]').addEventListener('click', () => dialog.close());

  form.addEventListener('submit', (e) => {
    const name = select.value;
    if (!name || stateNames().includes(name)) {
      e.preventDefault();
      error.textContent = name ? `${name} is already on the dashboard.` : 'Choose a state.';
      error.hidden = false;
      select.focus();
      return;
    }
    added = [...added, name];
    saveAdded(added);
    redraw();
  });

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('.ind-remove');
    if (btn) {
      added = added.filter((n) => n !== btn.dataset.name);
      if (openName === btn.dataset.name) openName = null;
      saveAdded(added);
      redraw();
      return;
    }
    // Clicking anywhere on a box (except inside its open details) opens or closes it.
    const box = e.target.closest('.ind-box');
    if (!box || e.target.closest('.ind-detail')) return;
    const name = box.dataset.ind;
    openName = openName === name ? null : name;
    redraw();
    const again = [...grid.querySelectorAll('.ind-box')].find((b) => b.dataset.ind === name);
    again?.querySelector('.ind-expand')?.focus({ preventScroll: true });
    if (openName) again?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
}
