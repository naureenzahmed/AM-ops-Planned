// Activity mapping page: a dashboard of industries, one box each, with an
// "Add an industry" button. Industries added here are kept in this browser.

import { caseTypesView } from './case-types.js';
import { pivotView, bindPivot } from './pivot.js';
import { RECORDS } from './pivot-data.js';

// SAMPLE DATA (made up) — replace with real figures.
const BASE_INDUSTRIES = [
  { name: 'Technology', accounts: 42, activities: 318, pipeline: 2400000 },
  { name: 'Healthcare', accounts: 27, activities: 196, pipeline: 1650000 },
  { name: 'Pharmaceuticals', accounts: 15, activities: 121, pipeline: 1280000 },
  { name: 'Financial services', accounts: 33, activities: 254, pipeline: 2100000 },
  { name: 'Manufacturing', accounts: 21, activities: 142, pipeline: 940000 },
  { name: 'Retail & e-commerce', accounts: 24, activities: 167, pipeline: 780000 },
  { name: 'Energy & utilities', accounts: 12, activities: 88, pipeline: 1120000 },
  { name: 'Education', accounts: 18, activities: 103, pipeline: 460000 },
];

const STORE_KEY = 'revops.addedIndustries';

function loadAdded() {
  try {
    const list = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
    return Array.isArray(list) ? list.filter((n) => typeof n === 'string') : [];
  } catch { return []; }
}
function saveAdded(list) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch { /* storage off: keep for this visit only */ }
}

let added = loadAdded();
let openName = null; // the industry box that is expanded, if any

const money = (v) => '$' + (v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.round(v / 1000) + 'k');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function industries() {
  return [
    ...BASE_INDUSTRIES,
    ...added.map((name) => ({ name, accounts: 0, activities: 0, pipeline: 0, custom: true })),
  ];
}

// Breakdown shown when a box is expanded, from the same sample activity
// records the pivot table uses.
function topOf(recs, field, n = 3) {
  const counts = new Map();
  for (const r of recs) counts.set(r[field], (counts.get(r[field]) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, n);
}

function detailHtml(ind) {
  const recs = RECORDS.filter((r) => r.industry === ind.name);
  if (!recs.length) return '<div class="ind-detail"><p class="ind-empty">No activity logged yet. Details will show here once there is some.</p></div>';
  const total = recs.length;
  const list = (title, field) => `
    <div class="ind-col">
      <h4>${title}</h4>
      <ul>${topOf(recs, field).map(([k, c]) => `
        <li><span>${esc(k)}</span><span class="ind-n">${c}<small> · ${Math.round((c / total) * 100)}%</small></span></li>`).join('')}
      </ul>
    </div>`;
  const minutes = recs.reduce((a, r) => a + r.minutes, 0);
  return `
    <div class="ind-detail" id="ind-detail-${slug(ind.name)}">
      <p class="ind-detail-sum">${total} logged activities this year · ${Math.round(minutes / 60)} hours spent</p>
      <div class="ind-cols">
        ${list('Top case types', 'caseType')}
        ${list('Activity types', 'activityType')}
        ${list('Top states', 'state')}
        ${list('Most active reps', 'rep')}
      </div>
    </div>`;
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

function boxHtml(ind, maxActivities) {
  const share = maxActivities ? Math.round((ind.activities / maxActivities) * 100) : 0;
  const open = openName === ind.name;
  return `
    <article class="ind-box${open ? ' open' : ''}" data-ind="${esc(ind.name)}">
      <div class="ind-top">
        <h3><button class="ind-expand" type="button" aria-expanded="${open}" aria-controls="ind-detail-${slug(ind.name)}">${esc(ind.name)}<span class="ind-chev" aria-hidden="true"></span></button></h3>
        ${ind.custom ? `<button class="ind-remove" type="button" data-name="${esc(ind.name)}" aria-label="Remove ${esc(ind.name)}" title="Remove">×</button>` : ''}
      </div>
      <dl class="ind-stats">
        <div><dt>Accounts</dt><dd>${ind.accounts}</dd></div>
        <div><dt>Activities</dt><dd>${ind.activities}</dd></div>
        <div><dt>Open pipeline</dt><dd>${ind.pipeline ? money(ind.pipeline) : '$0'}</dd></div>
      </dl>
      <div class="ind-meter" title="Activity relative to the busiest industry">
        <span style="width:${share}%"></span>
      </div>
      <p class="ind-foot">${ind.custom ? 'No activity yet' : `${share}% of busiest industry`}</p>
      ${open ? detailHtml(ind) : ''}
    </article>`;
}

function gridHtml() {
  const list = industries();
  const max = Math.max(...list.map((s) => s.activities));
  return list.map((s) => boxHtml(s, max)).join('');
}

// Header action for the page title row (the title itself comes from app.js).
export const ADD_INDUSTRY_BUTTON = `
      <button class="btn btn-primary add-ind" type="button">
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>
        Add an industry
      </button>`;

export function activityView() {
  return `
    ${pivotView()}

    <section class="card ind-card">
      <div class="card-head">
        <div>
          <h2>Industries</h2>
          <p class="sub">Accounts, activities in the last 30 days and open pipeline by industry</p>
        </div>
      </div>
      <div class="ind-grid">${gridHtml()}</div>
      <p class="note">Sample data.</p>
    </section>

    ${caseTypesView()}

    <dialog class="ind-dialog">
      <form method="dialog" class="ind-form">
        <h2>Add an industry</h2>
        <label for="ind-name">Industry name</label>
        <input id="ind-name" name="name" type="text" maxlength="40" autocomplete="off" placeholder="e.g. Logistics" required />
        <p class="form-error" hidden></p>
        <div class="form-actions">
          <button class="btn" type="button" value="cancel">Cancel</button>
          <button class="btn btn-primary" type="submit" value="add">Add industry</button>
        </div>
      </form>
    </dialog>`;
}

export function bindActivity(root) {
  bindPivot(root);
  const grid = root.querySelector('.ind-grid');
  if (!grid) return;
  const dialog = root.querySelector('.ind-dialog');
  const form = dialog.querySelector('form');
  const input = dialog.querySelector('#ind-name');
  const error = dialog.querySelector('.form-error');
  const redraw = () => { grid.innerHTML = gridHtml(); };

  root.querySelector('.add-ind').addEventListener('click', () => {
    form.reset();
    error.hidden = true;
    dialog.showModal();
    input.focus();
  });
  dialog.querySelector('button[value="cancel"]').addEventListener('click', () => dialog.close());

  form.addEventListener('submit', (e) => {
    const name = input.value.trim().replace(/\s+/g, ' ');
    const taken = industries().some((i) => i.name.toLowerCase() === name.toLowerCase());
    if (!name || taken) {
      e.preventDefault();
      error.textContent = name ? `${name} is already on the dashboard.` : 'Enter an industry name.';
      error.hidden = false;
      input.focus();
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
