# simpsons-ua

Chrome extension that tracks your watch history on [simpsonsua.tv](https://simpsonsua.tv/) and adds an embedded menu with history functionality.

## Features

- Automatically records episodes you visit
- Floating button (📺) injected on episode pages
- Slide-in history panel with search, delete, and clear
- Extension popup with full history view
- Persistent storage via `chrome.storage.local`

## Development

```bash
npm install
npm run dev      # build + watch
npm run build    # production build
npm run lint     # eslint
npm test         # jest
```

Load `dist/` as an unpacked extension in `chrome://extensions/` (Developer mode).
