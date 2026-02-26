const STORAGE_KEY = 'simpsons_ua_history';
const MAX_HISTORY_ITEMS = 500;

function parseEpisodeUrl(url) {
  const match = url.match(/sezon-(\d+)\/\d+-(\d+)-sezon-(\d+)-seriya/);
  if (match) {
    return {
      season: parseInt(match[1], 10),
      episode: parseInt(match[3], 10),
    };
  }
  return null;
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
  parseEpisodeUrl,
  getHistory,
  addToHistory,
  removeFromHistory,
  clearHistory,
};
