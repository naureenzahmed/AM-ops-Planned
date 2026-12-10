// Activity mapping page: a dashboard of US states, one box each, with an
// "Add a state" button. States added here are kept in this browser.

export const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware',
  'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
  'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota',
  'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey',
  'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon',
  'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah',
  'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming',
];

// SAMPLE DATA (made up) — replace with real figures.
const BASE_STATES = [
  { name: 'California', accounts: 42, activities: 318, pipeline: 2400000 },
  { name: 'Texas', accounts: 33, activities: 254, pipeline: 2100000 },
  { name: 'Florida', accounts: 27, activities: 196, pipeline: 1650000 },
  { name: 'New York', accounts: 24, activities: 167, pipeline: 1280000 },
  { name: 'Illinois', accounts: 21, activities: 142, pipeline: 940000 },
  { name: 'Georgia', accounts: 18, activities: 121, pipeline: 1120000 },
  { name: 'Washington', accounts: 15, activities: 103, pipeline: 780000 },
  { name: 'Colorado', accounts: 12, activities: 88, pipeline: 460000 },
];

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

const money = (v) => '$' + (v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.round(v / 1000) + 'k');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function states() {
  return [
    ...BASE_STATES,
    ...added.map((name) => ({ name, accounts: 0, activities: 0, pipeline: 0, custom: true })),
  ];
}
const available = () => US_STATES.filter((n) => !states().some((s) => s.name === n));

function boxHtml(st, maxActivities) {
  const share = maxActivities ? Math.round((st.activities / maxActivities) * 100) : 0;
  return `
    <article class="ind-box">
      <div class="ind-top">
        <h3>${esc(st.name)}</h3>
        ${st.custom ? `<button class="ind-remove" type="button" data-name="${esc(st.name)}" aria-label="Remove ${esc(st.name)}" title="Remove">×</button>` : ''}
      </div>
      <div class="ind-stats">
        <div><span class="s-val">${st.accounts}</span><span class="s-label">Accounts</span></div>
        <div><span class="s-val">${st.activities}</span><span class="s-label">Activities</span></div>
        <div><span class="s-val">${st.pipeline ? money(st.pipeline) : '$0'}</span><span class="s-label">Open pipeline</span></div>
      </div>
      <div class="ind-meter" title="Activity relative to the busiest state">
        <span style="width:${share}%"></span>
      </div>
      <p class="ind-foot">${st.custom ? 'No activity yet' : `${share}% of busiest state`}</p>
    </article>`;
}

function gridHtml() {
  const list = states();
  const max = Math.max(...list.map((s) => s.activities));
  return list.map((s) => boxHtml(s, max)).join('');
}

// Header action for the page title row (the title itself comes from app.js).
export const ADD_STATE_BUTTON = `
      <button class="btn btn-primary add-ind" type="button">
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>
        Add a state
      </button>`;

export function activityView() {
  return `
    <section class="card ind-card">
      <div class="card-head">
        <div>
          <h2>States</h2>
          <p class="sub">Accounts, activities in the last 30 days and open pipeline by US state</p>
        </div>
      </div>
      <div class="ind-grid">${gridHtml()}</div>
      <p class="note">Sample data.</p>
    </section>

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
  const grid = root.querySelector('.ind-grid');
  if (!grid) return;
  const dialog = root.querySelector('.ind-dialog');
  const form = dialog.querySelector('form');
  const select = dialog.querySelector('#ind-name');
  const error = dialog.querySelector('.form-error');
  const redraw = () => { grid.innerHTML = gridHtml(); };

  root.querySelector('.add-ind').addEventListener('click', () => {
    const left = available();
    select.innerHTML = `<option value="">Choose a state</option>${left.map((n) => `<option>${esc(n)}</option>`).join('')}`;
    select.disabled = !left.length;
    error.textContent = left.length ? '' : 'Every state is already on the dashboard.';
    error.hidden = !!left.length;
    dialog.showModal();
    select.focus();
  });
  dialog.querySelector('button[value="cancel"]').addEventListener('click', () => dialog.close());

  form.addEventListener('submit', (e) => {
    const name = select.value;
    if (!name || !available().includes(name)) {
      e.preventDefault();
      error.textContent = 'Choose a state.';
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
    if (!btn) return;
    added = added.filter((n) => n !== btn.dataset.name);
    saveAdded(added);
    redraw();
  });
}
