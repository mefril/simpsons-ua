import {
  addToHistory,
  getHistory,
  removeFromHistory,
  clearHistory,
  parseEpisodeUrl,
  getCartoonName,
  groupByCartoon,
} from './lib/storage.js';

function detectCartoonFromPage(season, episode) {
  const pageText = document.body?.innerText || '';
  const re = new RegExp(
    `(.+?)\\s+${season}\\s+сезон\\s+${episode}\\s+серія`,
    'm',
  );
  const match = pageText.match(re);
  if (match) {
    const raw = match[1].trim().split('\n').pop().trim();
    if (raw && raw.length < 60) return raw;
  }
  return null;
}

function getEpisodeInfo() {
  const url = window.location.href;
  const parsed = parseEpisodeUrl(url);
  if (!parsed) return null;

  const { season, episode, cartoonSlug } = parsed;

  const titleEl = document.querySelector('h1')
    || document.querySelector('.short-title')
    || document.querySelector('title');
  const title = titleEl
    ? titleEl.textContent.trim()
    : `Сезон ${season}, Серія ${episode}`;

  const cartoon =
    detectCartoonFromPage(season, episode) || getCartoonName(cartoonSlug);

  return {
    url: url.split('?')[0].split('#')[0],
    title,
    cartoon,
    season,
    episode,
  };
}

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

function createPanel() {
  const panel = document.createElement('div');
  panel.id = 'sua-history-panel';
  panel.innerHTML = `
    <div class="sua-header">
      <span class="sua-logo">📺</span>
      <span class="sua-title">Історія перегляду</span>
      <div class="sua-header-actions">
        <button class="sua-btn sua-btn-clear" title="Очистити історію">🗑️</button>
        <button class="sua-btn sua-btn-close" title="Закрити">✕</button>
      </div>
    </div>
    <div class="sua-search">
      <input type="text" class="sua-search-input" placeholder="Пошук серій..." />
    </div>
    <div class="sua-body">
      <div class="sua-list"></div>
    </div>
  `;

  document.body.appendChild(panel);

  panel.querySelector('.sua-btn-close').addEventListener('click', () => {
    panel.classList.remove('sua-open');
  });

  panel.querySelector('.sua-btn-clear').addEventListener('click', async () => {
    if (confirm('Очистити всю історію перегляду?')) {
      await clearHistory();
      renderList(panel, []);
    }
  });

  panel.querySelector('.sua-search-input').addEventListener('input', async (e) => {
    const query = e.target.value.toLowerCase();
    const history = await getHistory();
    const filtered = history.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        (item.cartoon || '').toLowerCase().includes(query) ||
        `s${String(item.season).padStart(2, '0')}e${String(item.episode).padStart(2, '0')}`.includes(query),
    );
    renderList(panel, filtered);
  });

  return panel;
}

function renderList(panel, items) {
  const listEl = panel.querySelector('.sua-list');
  const currentUrl = window.location.href.split('?')[0].split('#')[0];

  if (items.length === 0) {
    listEl.innerHTML = '<div class="sua-empty">Історія порожня</div>';
    return;
  }

  const groups = groupByCartoon(items);

  listEl.innerHTML = groups.map((group) => `
    <div class="sua-group">
      <div class="sua-group-header">
        <span class="sua-group-name">${escapeHtml(group.name)}</span>
        <span class="sua-group-count">${group.items.length}</span>
      </div>
      ${group.items.map((item) => `
        <a href="${escapeHtml(item.url)}" class="sua-item ${item.url === currentUrl ? 'sua-current' : ''}">
          <div class="sua-item-top">
            <span class="sua-badge">S${String(item.season).padStart(2, '0')}E${String(item.episode).padStart(2, '0')}</span>
            <span class="sua-item-title">${escapeHtml(item.title)}</span>
          </div>
          <div class="sua-item-date">${formatDate(item.watchedAt)}</div>
        </a>
      `).join('')}
    </div>
  `).join('');

  listEl.querySelectorAll('.sua-item').forEach((el) => {
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'sua-item-delete';
    deleteBtn.textContent = '✕';
    deleteBtn.title = 'Видалити';
    deleteBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const url = el.getAttribute('href');
      const history = await removeFromHistory(url);
      renderList(panel, history);
    });
    el.appendChild(deleteBtn);
  });
}

function createToggleButton() {
  const btn = document.createElement('button');
  btn.id = 'sua-toggle-btn';
  btn.innerHTML = '📺';
  btn.title = 'Історія перегляду';
  document.body.appendChild(btn);
  return btn;
}

async function init() {
  const episodeInfo = getEpisodeInfo();
  if (episodeInfo) {
    await addToHistory(episodeInfo);
  }

  const panel = createPanel();
  const toggleBtn = createToggleButton();

  toggleBtn.addEventListener('click', async () => {
    const isOpen = panel.classList.toggle('sua-open');
    if (isOpen) {
      const history = await getHistory();
      renderList(panel, history);
      panel.querySelector('.sua-search-input').value = '';
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
