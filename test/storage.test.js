const {
  parseEpisodeUrl,
  getCartoonName,
  groupByCartoon,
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
  test('parses a Simpsons episode URL (no cartoon prefix)', () => {
    const result = parseEpisodeUrl(
      'https://simpsonsua.tv/sezon-23/578-23-sezon-13-seriya.html',
    );
    expect(result).toEqual({ season: 23, episode: 13, cartoonSlug: '' });
  });

  test('parses season 1 episode 1', () => {
    const result = parseEpisodeUrl(
      'https://simpsonsua.tv/sezon-1/1-1-sezon-1-seriya.html',
    );
    expect(result).toEqual({ season: 1, episode: 1, cartoonSlug: '' });
  });

  test('parses a Futurama episode URL', () => {
    const result = parseEpisodeUrl(
      'https://simpsonsua.tv/futurama-sezon-2/646-futurama-2-sezon-2-seriya.html',
    );
    expect(result).toEqual({ season: 2, episode: 2, cartoonSlug: 'futurama' });
  });

  test('parses a South Park episode URL', () => {
    const result = parseEpisodeUrl(
      'https://simpsonsua.tv/south-park-sezon-2/1417-south-park-2-sezon-18-seriya.html',
    );
    expect(result).toEqual({ season: 2, episode: 18, cartoonSlug: 'south-park' });
  });

  test('parses another South Park episode URL', () => {
    const result = parseEpisodeUrl(
      'https://simpsonsua.tv/south-park-sezon-5/1466-south-park-5-sezon-12-seriya.html',
    );
    expect(result).toEqual({ season: 5, episode: 12, cartoonSlug: 'south-park' });
  });

  test('returns null for non-episode URL', () => {
    expect(parseEpisodeUrl('https://simpsonsua.tv/')).toBeNull();
  });

  test('returns null for unrelated URL', () => {
    expect(parseEpisodeUrl('https://google.com')).toBeNull();
  });
});

describe('getCartoonName', () => {
  test('returns Сімпсони for empty slug', () => {
    expect(getCartoonName('')).toBe('Сімпсони');
  });

  test('returns known cartoon name for futurama', () => {
    expect(getCartoonName('futurama')).toBe('Футурама');
  });

  test('returns known cartoon name for south-park', () => {
    expect(getCartoonName('south-park')).toBe('Саус Парк');
  });

  test('returns known cartoon name for griffiny', () => {
    expect(getCartoonName('griffiny')).toBe('Гріфіни');
  });

  test('capitalizes unknown slug as fallback', () => {
    expect(getCartoonName('some-new-cartoon')).toBe('Some New Cartoon');
  });
});

describe('groupByCartoon', () => {
  test('groups items by cartoon field', () => {
    const items = [
      { cartoon: 'Сімпсони', title: 'A', season: 1, episode: 1, watchedAt: 3 },
      { cartoon: 'Футурама', title: 'B', season: 1, episode: 1, watchedAt: 2 },
      { cartoon: 'Сімпсони', title: 'C', season: 1, episode: 2, watchedAt: 1 },
    ];
    const groups = groupByCartoon(items);
    expect(groups).toHaveLength(2);
    expect(groups[0].name).toBe('Сімпсони');
    expect(groups[0].items).toHaveLength(2);
    expect(groups[1].name).toBe('Футурама');
    expect(groups[1].items).toHaveLength(1);
  });

  test('preserves insertion order (most recent cartoon first)', () => {
    const items = [
      { cartoon: 'Футурама', title: 'B', watchedAt: 3 },
      { cartoon: 'Сімпсони', title: 'A', watchedAt: 2 },
      { cartoon: 'Саус Парк', title: 'C', watchedAt: 1 },
    ];
    const groups = groupByCartoon(items);
    expect(groups.map((g) => g.name)).toEqual(['Футурама', 'Сімпсони', 'Саус Парк']);
  });

  test('returns empty array for empty input', () => {
    expect(groupByCartoon([])).toEqual([]);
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
      cartoon: 'Сімпсони',
      season: 1,
      episode: 1,
    };

    const result = await addToHistory(entry);
    expect(result).toHaveLength(1);
    expect(result[0].url).toBe(entry.url);
    expect(result[0].cartoon).toBe('Сімпсони');
    expect(result[0].watchedAt).toBeDefined();
  });

  test('moves duplicate to top of history', async () => {
    const entry1 = {
      url: 'https://simpsonsua.tv/sezon-1/1-1-sezon-1-seriya.html',
      title: 'Серія 1',
      cartoon: 'Сімпсони',
      season: 1,
      episode: 1,
    };
    const entry2 = {
      url: 'https://simpsonsua.tv/futurama-sezon-1/100-futurama-1-sezon-2-seriya.html',
      title: 'Серія 2',
      cartoon: 'Футурама',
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
        cartoon: 'Сімпсони',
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
      cartoon: 'Сімпсони',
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
      cartoon: 'Сімпсони',
      season: 1,
      episode: 1,
    });
    await addToHistory({
      url: 'https://simpsonsua.tv/futurama-sezon-1/100-futurama-1-sezon-2-seriya.html',
      title: 'Серія 2',
      cartoon: 'Футурама',
      season: 1,
      episode: 2,
    });

    const result = await clearHistory();
    expect(result).toEqual([]);

    const history = await getHistory();
    expect(history).toEqual([]);
  });
});
