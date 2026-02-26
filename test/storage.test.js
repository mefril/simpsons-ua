const {
  parseEpisodeUrl,
  getHistory,
  addToHistory,
  removeFromHistory,
  clearHistory,
  MAX_HISTORY_ITEMS,
} = require('../src/lib/storage.js');

beforeEach(() => {
  global.resetChromeMockStore();
});

describe('parseEpisodeUrl', () => {
  test('parses a valid episode URL', () => {
    const result = parseEpisodeUrl(
      'https://simpsonsua.tv/sezon-23/578-23-sezon-13-seriya.html',
    );
    expect(result).toEqual({ season: 23, episode: 13 });
  });

  test('parses season 1 episode 1', () => {
    const result = parseEpisodeUrl(
      'https://simpsonsua.tv/sezon-1/1-1-sezon-1-seriya.html',
    );
    expect(result).toEqual({ season: 1, episode: 1 });
  });

  test('returns null for non-episode URL', () => {
    const result = parseEpisodeUrl('https://simpsonsua.tv/');
    expect(result).toBeNull();
  });

  test('returns null for unrelated URL', () => {
    const result = parseEpisodeUrl('https://google.com');
    expect(result).toBeNull();
  });
});

describe('getHistory', () => {
  test('returns empty array when no history exists', async () => {
    const history = await getHistory();
    expect(history).toEqual([]);
  });
});

describe('addToHistory', () => {
  test('adds an episode to history', async () => {
    const entry = {
      url: 'https://simpsonsua.tv/sezon-1/1-1-sezon-1-seriya.html',
      title: 'Серія 1',
      season: 1,
      episode: 1,
    };

    const result = await addToHistory(entry);
    expect(result).toHaveLength(1);
    expect(result[0].url).toBe(entry.url);
    expect(result[0].title).toBe(entry.title);
    expect(result[0].watchedAt).toBeDefined();
  });

  test('moves duplicate to top of history', async () => {
    const entry1 = {
      url: 'https://simpsonsua.tv/sezon-1/1-1-sezon-1-seriya.html',
      title: 'Серія 1',
      season: 1,
      episode: 1,
    };
    const entry2 = {
      url: 'https://simpsonsua.tv/sezon-1/2-1-sezon-2-seriya.html',
      title: 'Серія 2',
      season: 1,
      episode: 2,
    };

    await addToHistory(entry1);
    await addToHistory(entry2);
    const result = await addToHistory(entry1);

    expect(result).toHaveLength(2);
    expect(result[0].url).toBe(entry1.url);
    expect(result[1].url).toBe(entry2.url);
  });

  test('trims history beyond max items', async () => {
    for (let i = 0; i < MAX_HISTORY_ITEMS + 5; i++) {
      await addToHistory({
        url: `https://simpsonsua.tv/sezon-1/${i}-1-sezon-${i}-seriya.html`,
        title: `Серія ${i}`,
        season: 1,
        episode: i,
      });
    }

    const history = await getHistory();
    expect(history.length).toBeLessThanOrEqual(MAX_HISTORY_ITEMS);
  });
});

describe('removeFromHistory', () => {
  test('removes an episode by URL', async () => {
    const entry = {
      url: 'https://simpsonsua.tv/sezon-1/1-1-sezon-1-seriya.html',
      title: 'Серія 1',
      season: 1,
      episode: 1,
    };

    await addToHistory(entry);
    const result = await removeFromHistory(entry.url);
    expect(result).toEqual([]);
  });
});

describe('clearHistory', () => {
  test('removes all history', async () => {
    await addToHistory({
      url: 'https://simpsonsua.tv/sezon-1/1-1-sezon-1-seriya.html',
      title: 'Серія 1',
      season: 1,
      episode: 1,
    });
    await addToHistory({
      url: 'https://simpsonsua.tv/sezon-1/2-1-sezon-2-seriya.html',
      title: 'Серія 2',
      season: 1,
      episode: 2,
    });

    const result = await clearHistory();
    expect(result).toEqual([]);

    const history = await getHistory();
    expect(history).toEqual([]);
  });
});
