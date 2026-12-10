// Customers section on the Forecasting & client management page: one row per
// customer company with users, revenue and their champion.

// SAMPLE DATA (made up companies and people) — replace with real figures.
const CUSTOMERS = [
  { company: 'Northwind Logistics', currentUsers: 184, allUsers: 220, expected: 1450000, current: 1210000, champion: 'Priya Raman', championType: 'Executive sponsor' },
  { company: 'Bluefin Analytics', currentUsers: 96, allUsers: 140, expected: 980000, current: 905000, champion: 'Marcus Lee', championType: 'Power user' },
  { company: 'Cedar & Pine Health', currentUsers: 212, allUsers: 260, expected: 1320000, current: 1125000, champion: 'Elena Vasquez', championType: 'Economic buyer' },
  { company: 'Halcyon Retail Group', currentUsers: 58, allUsers: 110, expected: 640000, current: 470000, champion: 'Tom Okafor', championType: 'Technical champion' },
  { company: 'Lumen Financial', currentUsers: 143, allUsers: 150, expected: 1180000, current: 1095000, champion: 'Hannah Becker', championType: 'Executive sponsor' },
  { company: 'Orbital Freight', currentUsers: 37, allUsers: 75, expected: 410000, current: 285000, champion: 'Diego Morales', championType: 'Power user' },
  { company: 'Quarry Street Media', currentUsers: 71, allUsers: 90, expected: 560000, current: 520000, champion: 'Aisha Khan', championType: 'Economic buyer' },
  { company: 'Redwood Civic Labs', currentUsers: 122, allUsers: 180, expected: 890000, current: 760000, champion: 'Sam Whitfield', championType: 'Technical champion' },
  { company: 'Saltmarsh Energy', currentUsers: 165, allUsers: 200, expected: 1240000, current: 1080000, champion: 'Mei Tanaka', championType: 'Executive sponsor' },
  { company: 'Tidewater Education', currentUsers: 89, allUsers: 130, expected: 720000, current: 610000, champion: 'Jonah Price', championType: 'Power user' },
  { company: 'Vantage Point Studios', currentUsers: 44, allUsers: 60, expected: 450000, current: 395000, champion: 'Clara Novak', championType: 'Economic buyer' },
  { company: 'Willowbrook Foods', currentUsers: 103, allUsers: 125, expected: 860000, current: 545000, champion: 'Ravi Patel', championType: 'Technical champion' },
];

const COLUMNS = [
  { key: 'company', label: 'Company', type: 'text' },
  { key: 'currentUsers', label: 'Current users', type: 'num' },
  { key: 'allUsers', label: 'All users', type: 'num' },
  { key: 'expected', label: 'Expected revenue', type: 'num' },
  { key: 'current', label: 'Current revenue', type: 'num' },
  { key: 'champion', label: 'Champion', type: 'text' },
  { key: 'championType', label: 'Champion type', type: 'text' },
];

let sort = { key: 'expected', dir: -1 };

const money = (v) => '$' + (v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : Math.round(v / 1000) + 'k');
const num = (v) => v.toLocaleString('en-US');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function rows() {
  return [...CUSTOMERS].sort((a, b) => {
    const x = a[sort.key], y = b[sort.key];
    return (typeof x === 'string' ? x.localeCompare(y) : x - y) * sort.dir;
  });
}

function tableHtml() {
  const list = rows();
  const tot = (k) => CUSTOMERS.reduce((s, c) => s + c[k], 0);
  return `
    <table class="cust-table">
      <thead><tr>
        ${COLUMNS.map((c) => {
          const on = sort.key === c.key;
          const aria = on ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none';
          return `<th class="${c.type}" aria-sort="${aria}">
            <button type="button" data-key="${c.key}">${c.label}<span class="arrow">${on ? (sort.dir === 1 ? '↑' : '↓') : ''}</span></button>
          </th>`;
        }).join('')}
      </tr></thead>
      <tbody>
        ${list.map((c) => {
          const pct = Math.round((c.currentUsers / c.allUsers) * 100);
          const rev = Math.round((c.current / c.expected) * 100);
          return `<tr>
            <td class="text company">${esc(c.company)}</td>
            <td class="num">${num(c.currentUsers)}<span class="sub-val">${pct}% active</span></td>
            <td class="num">${num(c.allUsers)}</td>
            <td class="num">${money(c.expected)}</td>
            <td class="num">${money(c.current)}<span class="sub-val">${rev}% of expected</span></td>
            <td class="text nowrap">${esc(c.champion)}</td>
            <td class="text"><span class="pill">${esc(c.championType)}</span></td>
          </tr>`;
        }).join('')}
      </tbody>
      <tfoot><tr>
        <td class="text">Total · ${CUSTOMERS.length} companies</td>
        <td class="num">${num(tot('currentUsers'))}</td>
        <td class="num">${num(tot('allUsers'))}</td>
        <td class="num">${money(tot('expected'))}</td>
        <td class="num">${money(tot('current'))}</td>
        <td></td><td></td>
      </tr></tfoot>
    </table>`;
}

export function customersView() {
  return `
    <section class="card cust-card">
      <div class="card-head">
        <div>
          <h2>Customers</h2>
          <p class="sub">Users, revenue and champion for each customer company</p>
        </div>
      </div>
      <div class="table-scroll">${tableHtml()}</div>
      <p class="note">Sample data. Click a column heading to sort.</p>
    </section>`;
}

export function bindCustomers(root) {
  const box = root.querySelector('.cust-card .table-scroll');
  if (!box) return;
  box.addEventListener('click', (e) => {
    const btn = e.target.closest('th button');
    if (!btn) return;
    const key = btn.dataset.key;
    const isText = COLUMNS.find((c) => c.key === key).type === 'text';
    sort = sort.key === key ? { key, dir: -sort.dir } : { key, dir: isText ? 1 : -1 };
    box.innerHTML = tableHtml();
    box.querySelector(`th button[data-key="${key}"]`).focus();
  });
}
