import { getHistory, clearHistory, groupByCartoon } from './lib/storage.js';

function formatDate(timestamp) {
  const d = new Date(timestamp);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function renderList(items) {
  const listEl = document.getElementById('list');
  const statsEl = document.getElementById('stats');

  statsEl.textContent = `Переглянуто: ${items.length} серій`;

  if (items.length === 0) {
    listEl.innerHTML = '<div class="empty">Історія порожня — перейдіть на simpsonsua.tv</div>';
    return;
  }

  const groups = groupByCartoon(items);

  listEl.innerHTML = groups.map((group) => `
    <div class="group">
      <div class="group-header">
        <span class="group-name">${escapeHtml(group.name)}</span>
        <span class="group-count">${group.items.length}</span>
      </div>
      ${group.items.map((item) => `
        <a href="${escapeHtml(item.url)}" target="_blank" class="item">
          <div class="item-top">
            <span class="badge">S${String(item.season).padStart(2, '0')}E${String(item.episode).padStart(2, '0')}</span>
            <span class="item-title">${escapeHtml(item.title)}</span>
          </div>
          <div class="item-date">${formatDate(item.watchedAt)}</div>
        </a>
      `).join('')}
    </div>
  `).join('');
}

async function loadAndRender(filter = '') {
  const history = await getHistory();
  const q = filter.toLowerCase();
  const filtered = q
    ? history.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.cartoon || '').toLowerCase().includes(q) ||
        `s${String(item.season).padStart(2, '0')}e${String(item.episode).padStart(2, '0')}`.includes(q),
    )
    : history;
  renderList(filtered);
}

document.addEventListener('DOMContentLoaded', () => {
  loadAndRender();

  document.getElementById('search').addEventListener('input', (e) => {
    loadAndRender(e.target.value);
  });

  document.getElementById('clear-btn').addEventListener('click', async () => {
    await clearHistory();
    loadAndRender();
  });
});
