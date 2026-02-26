const STORAGE_KEY = 'simpsons_ua_history';
const MAX_HISTORY_ITEMS = 500;

const KNOWN_CARTOONS = {
  '': 'Сімпсони',
  'futurama': 'Футурама',
  'south-park': 'Саус Парк',
  'griffin': 'Гріфіни',
  'griffiny': 'Гріфіни',
  'rik-i-morti': 'Рік та Морті',
  'rick-and-morty': 'Рік та Морті',
  'pivdennyj-park': 'Південний Парк',
  'bob-s-burgers': "Bob's Burgers",
  'american-dad': 'Американський Тато',
};

function parseEpisodeUrl(url) {
  try {
    const pathname = new URL(url).pathname;

    const seMatch = pathname.match(/(\d+)-sezon-(\d+)-seriya/);
    if (!seMatch) return null;

    const season = parseInt(seMatch[1], 10);
    const episode = parseInt(seMatch[2], 10);

    const dir = pathname.split('/').filter(Boolean)[0] || '';
    const slugMatch = dir.match(/^(.+)-sezon-\d+$/);
    const cartoonSlug = slugMatch ? slugMatch[1] : '';

    return { season, episode, cartoonSlug };
  } catch {
    return null;
  }
}

function getCartoonName(slug) {
  if (slug in KNOWN_CARTOONS) return KNOWN_CARTOONS[slug];
  if (!slug) return 'Сімпсони';
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function groupByCartoon(items) {
  const groups = {};
  const order = [];

  for (const item of items) {
    const key = item.cartoon || 'Інше';
    if (!groups[key]) {
      groups[key] = [];
      order.push(key);
    }
    groups[key].push(item);
  }

  return order.map((name) => ({ name, items: groups[name] }));
}

function getHistory() {
  return new Promise((resolve) => {
    chrome.storage.local.get([STORAGE_KEY], (result) => {
      resolve(result[STORAGE_KEY] || []);
    });
  });
}

function addToHistory(entry) {
  return getHistory().then((history) => {
    const existingIndex = history.findIndex((item) => item.url === entry.url);
    if (existingIndex !== -1) {
      history.splice(existingIndex, 1);
    }

    const updated = [
      { ...entry, watchedAt: Date.now() },
      ...history,
    ];

    const trimmed = updated.slice(0, MAX_HISTORY_ITEMS);

    return new Promise((resolve) => {
      chrome.storage.local.set({ [STORAGE_KEY]: trimmed }, () => {
        resolve(trimmed);
      });
    });
  });
}

function removeFromHistory(url) {
  return getHistory().then((history) => {
    const filtered = history.filter((item) => item.url !== url);
    return new Promise((resolve) => {
      chrome.storage.local.set({ [STORAGE_KEY]: filtered }, () => {
        resolve(filtered);
      });
    });
  });
}

function clearHistory() {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEY]: [] }, () => {
      resolve([]);
    });
  });
}

export {
  STORAGE_KEY,
  MAX_HISTORY_ITEMS,
  KNOWN_CARTOONS,
  parseEpisodeUrl,
  getCartoonName,
  groupByCartoon,
  getHistory,
  addToHistory,
  removeFromHistory,
  clearHistory,
};
