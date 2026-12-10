// Contact pop-up for a customer champion: email, meeting invite, LinkedIn,
// text message, Slack / Teams and phone. Each action opens the right app.

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const enc = encodeURIComponent;

const ICONS = {
  mail: '<rect x="3" y="5" width="16" height="12" rx="2"/><path d="m3.5 6 7.5 6 7.5-6"/>',
  calendar: '<rect x="3" y="5" width="16" height="14" rx="2"/><path d="M3 9h16M7 3v4M15 3v4"/><path d="M11 12v4M9 14h4"/>',
  linkedin: '<rect x="3" y="3" width="16" height="16" rx="3"/><path d="M7.5 10v5M7.5 7.2v.1M11 15v-5M11 12.5c0-1.5 1-2.5 2.2-2.5s1.8.8 1.8 2.3V15"/>',
  message: '<path d="M4 5h14v9H9l-4 3v-3H4z"/>',
  chat: '<path d="M4 6h10v7H8l-3 2.5V13H4z"/><path d="M14 9h4v6h-1v2l-2.5-2H10"/>',
  phone: '<path d="M6 3h3l1.5 4-2 1.3a10 10 0 0 0 5.2 5.2l1.3-2 4 1.5v3a2 2 0 0 1-2 2A15 15 0 0 1 4 5a2 2 0 0 1 2-2Z"/>',
};
const icon = (name) => `<svg viewBox="0 0 22 22" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

// Links for each action.
function links(c) {
  const first = c.champion.split(' ')[0];
  const subject = `${c.company} × Planned`;
  const body = `Hi ${first},\n\n`;
  const meeting = `${c.company} / Planned check-in`;
  const digits = c.phone.replace(/[^\d+]/g, '');
  return {
    email: `mailto:${c.email}?subject=${enc(subject)}&body=${enc(body)}`,
    google: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${enc(meeting)}&add=${enc(c.email)}&details=${enc(`Hi ${first}, sending over an invite to catch up.`)}`,
    outlook: `https://outlook.office.com/calendar/deeplink/compose?to=${enc(c.email)}&subject=${enc(meeting)}&body=${enc(`Hi ${first}, sending over an invite to catch up.`)}`,
    linkedin: c.linkedin || `https://www.linkedin.com/search/results/people/?keywords=${enc(`${c.champion} ${c.company}`)}`,
    sms: `sms:${digits}`,
    teams: `https://teams.microsoft.com/l/chat/0/0?users=${enc(c.email)}`,
    slack: c.slack ? `slack://user?team=${enc(c.slack.team)}&id=${enc(c.slack.user)}` : 'slack://open',
    tel: `tel:${digits}`,
  };
}

const ext = 'target="_blank" rel="noopener noreferrer"';

function bodyHtml(c) {
  const l = links(c);
  const initials = c.champion.split(' ').map((w) => w[0]).join('');
  return `
    <header class="ct-head">
      <span class="ct-avatar" aria-hidden="true">${esc(initials)}</span>
      <div class="ct-who">
        <h2 id="ct-title">${esc(c.champion)}</h2>
        <p>${esc(c.title)} · ${esc(c.company)}</p>
        <span class="pill">${esc(c.championType)}</span>
      </div>
      <button class="ct-close" type="button" aria-label="Close">×</button>
    </header>

    <ul class="ct-actions">
      <li>
        <a class="ct-row" href="${esc(l.email)}">
          ${icon('mail')}<span class="ct-text"><b>Send an email</b><span>${esc(c.email)}</span></span>
        </a>
      </li>
      <li class="ct-row ct-split">
        ${icon('calendar')}<span class="ct-text"><b>Send a meeting invite and email</b><span>They get the invite by email</span></span>
        <span class="ct-btns">
          <a class="btn btn-small" href="${esc(l.google)}" ${ext}>Google</a>
          <a class="btn btn-small" href="${esc(l.outlook)}" ${ext}>Outlook</a>
        </span>
      </li>
      <li>
        <a class="ct-row" href="${esc(l.linkedin)}" ${ext}>
          ${icon('linkedin')}<span class="ct-text"><b>LinkedIn</b><span>${c.linkedin ? 'Open their profile' : 'Find them on LinkedIn'}</span></span>
        </a>
      </li>
      <li>
        <a class="ct-row" href="${esc(l.sms)}">
          ${icon('message')}<span class="ct-text"><b>Direct message</b><span>Text ${esc(c.phone)}</span></span>
        </a>
      </li>
      <li class="ct-row ct-split">
        ${icon('chat')}<span class="ct-text"><b>Slack or Teams</b><span class="ct-hint">Message them in your chat app</span></span>
        <span class="ct-btns">
          <a class="btn btn-small ct-slack" href="${esc(l.slack)}">Slack</a>
          <a class="btn btn-small" href="${esc(l.teams)}" ${ext}>Teams</a>
        </span>
      </li>
      <li class="ct-row ct-split">
        ${icon('phone')}<span class="ct-text"><b>Phone</b><span>${esc(c.phone)}</span></span>
        <span class="ct-btns">
          <a class="btn btn-small" href="${esc(l.tel)}">Call</a>
          <button class="btn btn-small ct-copy" type="button" data-copy="${esc(c.phone)}">Copy</button>
        </span>
      </li>
    </ul>`;
}

let dialog = null;

function ensureDialog() {
  if (dialog && dialog.isConnected) return dialog;
  dialog = document.createElement('dialog');
  dialog.className = 'ct-dialog';
  dialog.setAttribute('aria-labelledby', 'ct-title');
  document.body.appendChild(dialog);

  dialog.addEventListener('click', async (e) => {
    if (e.target === dialog || e.target.closest('.ct-close')) { dialog.close(); return; }

    const copy = e.target.closest('.ct-copy');
    if (copy) {
      const ok = await writeClipboard(copy.dataset.copy);
      copy.textContent = ok ? 'Copied' : 'Copy failed';
      setTimeout(() => { copy.textContent = 'Copy'; }, 1500);
      return;
    }

    // Slack has no link that finds someone by email, so without their Slack
    // IDs we open Slack and copy their email to search with.
    const slack = e.target.closest('.ct-slack');
    if (slack && slack.getAttribute('href') === 'slack://open') {
      const email = dialog.dataset.email;
      const ok = await writeClipboard(email);
      const hint = dialog.querySelector('.ct-hint');
      if (hint) hint.textContent = ok ? `Opening Slack. Email copied: search for ${email}` : `Opening Slack. Search for ${email}`;
    }
  });
  return dialog;
}

async function writeClipboard(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

export function openContact(champion) {
  const d = ensureDialog();
  d.dataset.email = champion.email;
  d.innerHTML = bodyHtml(champion);
  d.showModal();
  d.querySelector('.ct-close').focus();
}
