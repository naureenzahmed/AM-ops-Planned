import { forecastingView, bindForecasting } from './forecasting.js';
import { customersView, bindCustomers } from './customers.js';
import { activityView, bindActivity } from './activity.js';

const LOGO = '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3 21h20"/><path d="M6 17v-5M11 17V8M16 17v-7M21 17V5"/></svg>';

// The pages in the side menu, in order. Each icon has its own colour.
const PAGES = {
  forecasting: {
    label: 'Forecasting & client management',
    color: '#1d5560',
    icon: '<path d="M3 15 8 10l3 3 7-7"/><path d="M14 6h4v4"/>',
  },
  activity: {
    label: 'Activity mapping',
    color: '#2b5aa0',
    icon: '<circle cx="5" cy="6" r="2"/><circle cx="17" cy="6" r="2"/><circle cx="11" cy="16" r="2"/><path d="M6.6 7.4 9.6 14.4M15.4 7.4 12.4 14.4M7 6h8"/>',
  },
  users: {
    label: 'Incoming users',
    color: '#a3223a',
    icon: '<circle cx="8" cy="8" r="3"/><path d="M3 18c.5-3 2.5-5 5-5s4.5 2 5 5"/><path d="M17 7v6M14 10h6"/>',
  },
  meetings: {
    label: 'Meetings and scheduling',
    color: '#c25a1f',
    icon: '<rect x="3" y="5" width="16" height="14" rx="2"/><path d="M3 9h16M7 3v4M15 3v4"/>',
  },
  design: {
    label: 'Material design system',
    color: '#5a3a8a',
    icon: '<circle cx="7" cy="7" r="3.5"/><rect x="12" y="3.5" width="7" height="7" rx="1"/><path d="M7 12.5 10.5 19h-7Z"/><path d="M12 15.5h7"/>',
  },
};

function route() {
  const key = location.hash.replace(/^#\/?/, '');
  return PAGES[key] ? key : 'home';
}

function render() {
  const page = route();
  const root = document.getElementById('root');
  document.title = page === 'home' ? 'Revenue Operations' : `${PAGES[page].label} · Revenue Operations`;

  root.innerHTML = `
    <div class="shell">
      <aside class="side">
        <a class="brand" href="#/home" title="Back to home">${LOGO}<span>Revenue Operations</span></a>
        <button class="btn menu-btn" type="button" aria-expanded="false">Menu</button>
        <nav class="nav" aria-label="Revenue Operations">
          ${Object.entries(PAGES).map(([key, p]) => `
            <a href="#/${key}" class="${key === page ? 'active' : ''}" ${key === page ? 'aria-current="page"' : ''}>
              <svg viewBox="0 0 22 22" fill="none" stroke="${p.color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p.icon}</svg>
              <span>${p.label}</span>
            </a>`).join('')}
        </nav>
      </aside>
      <main class="main ${page === 'home' ? 'home' : ''}">
        ${page === 'home'
          ? '<h1>Revenue Operations</h1>'
          : page === 'forecasting'
            ? `<h1>${PAGES[page].label}</h1>${forecastingView()}${customersView()}`
            : page === 'activity'
              ? activityView(PAGES[page].label)
              : `<h1>${PAGES[page].label}</h1><div class="empty-view">Not built yet.</div>`}
      </main>
    </div>`;

  if (page === 'forecasting') { bindForecasting(root); bindCustomers(root); }
  if (page === 'activity') bindActivity(root);

  const side = root.querySelector('.side');
  side.querySelector('.menu-btn').addEventListener('click', (e) => {
    const open = side.classList.toggle('open');
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });
}

window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
if (!location.hash) location.hash = '#/home';
render();
