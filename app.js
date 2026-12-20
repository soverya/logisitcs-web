// Freight exchange screen: tabs, lane selection, filter, data states, mobile menu.
// State that someone may want to share lives in the URL: ?mode=road&company=search&feed=chat
// Preview a data state with ?state=loading|empty|error (matrix and feed).

const params = new URLSearchParams(location.search);
const setParam = (key, value) => {
  params.set(key, value);
  history.replaceState(null, '', `${location.pathname}?${params}${location.hash}`);
};

// Tabs: arrow keys, Home and End move between them; selection writes to the URL.
document.querySelectorAll('[data-tabs]').forEach((list) => {
  const key = list.dataset.tabs;
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      const shared = tabs.every((x) => x.getAttribute('aria-controls') === t.getAttribute('aria-controls'));
      if (shared) { if (on) panel.setAttribute('aria-labelledby', t.id); } else panel.hidden = !on;
    });
    if (focus) tab.focus();
    setParam(key, tab.dataset.value);
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select(tabs[(next + tabs.length) % tabs.length], true);
    });
  });
  const initial = tabs.find((t) => t.dataset.value === params.get(key));
  if (initial) select(initial);
});

// Lane selection: each count toggles; the primary button searches the chosen lanes or everything.
const matrix = document.querySelector('[data-panel="exchange"]');
const searchBtn = matrix.querySelector('[data-search]');
const clearBtn = matrix.querySelector('[data-clear]');
const note = matrix.querySelector('[data-selection-note]');
const counts = [...matrix.querySelectorAll('.cnt')];
const lanes = ['loads from', 'loads to', 'transport from', 'transport to'];
counts.forEach((btn) => {
  const cell = btn.closest('td');
  const row = btn.closest('tr');
  const country = row.querySelector('th').lastChild.textContent.trim();
  btn.setAttribute('aria-label', `${btn.textContent} ${lanes[cell.cellIndex - 1]} ${country}`);
});
const syncSelection = () => {
  const n = counts.filter((b) => b.getAttribute('aria-pressed') === 'true').length;
  searchBtn.textContent = n ? `Search ${n} selected` : 'Search all';
  clearBtn.hidden = !n;
  note.textContent = n ? `${n} lane${n > 1 ? 's' : ''} selected.` : 'Pick counts in the table to search those lanes only.';
};
matrix.addEventListener('click', (e) => {
  const btn = e.target.closest('.cnt');
  if (!btn) return;
  btn.setAttribute('aria-pressed', String(btn.getAttribute('aria-pressed') !== 'true'));
  syncSelection();
});
clearBtn.addEventListener('click', () => {
  counts.forEach((b) => b.setAttribute('aria-pressed', 'false'));
  syncSelection();
  searchBtn.focus();
});
searchBtn.addEventListener('click', () => {
  note.textContent = 'Search is not connected yet. Wire this button to the results route.';
});

// Country filter: name or two-letter code; no match shows the empty state.
const filter = document.getElementById('country-filter');
const rows = [...matrix.querySelectorAll('[data-rows] tr')];
const applyFilter = () => {
  const q = filter.value.trim().toLowerCase();
  let shown = 0;
  rows.forEach((r) => {
    const hit = !q || r.querySelector('th').textContent.toLowerCase().includes(q);
    r.hidden = !hit;
    if (hit) shown++;
  });
  matrix.dataset.state = shown ? 'full' : 'empty';
};
filter.addEventListener('input', applyFilter);
matrix.querySelector('[data-reset-filter]').addEventListener('click', () => { filter.value = ''; applyFilter(); filter.focus(); });

// Data states preview, and retry from the error state.
const preview = params.get('state');
document.querySelectorAll('[data-panel][data-state]').forEach((panel) => {
  if (['loading', 'empty', 'error'].includes(preview)) panel.dataset.state = preview;
  panel.querySelector('[data-retry]')?.addEventListener('click', () => {
    panel.dataset.state = 'loading';
    setTimeout(() => { panel.dataset.state = 'full'; }, 900);
  });
});

// Company check: a form that posts nowhere yet.
document.querySelectorAll('form[data-endpoint]').forEach((form) => {
  const input = form.querySelector('input');
  const help = form.querySelector('[aria-live]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = input.value.trim().length > 1;
    input.toggleAttribute('aria-invalid', !ok);
    if (!ok) {
      input.setAttribute('aria-describedby', help.id);
      help.textContent = 'Write at least two letters of the name, or the full registration code.';
      input.focus();
      return;
    }
    help.textContent = form.dataset.endpoint ? 'Checking…' : 'Nothing was sent: company search is not connected yet.';
  });
});

// Mobile menu.
const toggle = document.querySelector('.menu-toggle');
const sidebar = document.getElementById('sidebar');
const setMenu = (open) => {
  sidebar.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
};
toggle.addEventListener('click', () => setMenu(!sidebar.classList.contains('is-open')));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sidebar.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
});
