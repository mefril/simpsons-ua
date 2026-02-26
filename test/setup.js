const store = {};

global.chrome = {
  storage: {
    local: {
      get(keys, callback) {
        const result = {};
        for (const key of keys) {
          if (store[key] !== undefined) {
            result[key] = JSON.parse(JSON.stringify(store[key]));
          }
        }
        callback(result);
      },
      set(items, callback) {
        for (const [key, value] of Object.entries(items)) {
          store[key] = JSON.parse(JSON.stringify(value));
        }
        if (callback) callback();
      },
    },
  },
  runtime: {
    onInstalled: { addListener: jest.fn() },
  },
};

global.chromeMockStore = store;

global.resetChromeMockStore = () => {
  for (const key of Object.keys(store)) {
    delete store[key];
  }
};
