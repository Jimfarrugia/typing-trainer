# symtype

A typing trainer for the Symbols layer of my Silakka54 ([keymap](https://github.com/Jimfarrugia/zmk-config-silakka54-wireless)). Poimandres colours, monkeytype-style layout.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # engine, generator and keymap checks
npm run build && npm run preview   # production build, still saving to data/
npm run serve    # build, then serve on your network at http://<this machine's IP>:4173
```

The app has to be served by Vite (`dev` or `preview`): the server is what reads and writes `data/`. Opening `dist/index.html` directly won't work.

`npm run serve` has no login: anyone on the same network can open the app and change your data, so only use it on a network you trust. Open it by IP address; hostnames like `mypc.local` are blocked unless added to `server.allowedHosts` in `vite.config.ts`.

## Modes

| Mode | What it does |
| --- | --- |
| **training** | 22 levels in the style of typingstudy. Each level adds a mirrored pair of keys (same finger, one per hand) and moves from isolated drills (`(( ))`, `f(f( j)j)`) to key groups, symbol-wrapped words, and real React/Bash lines. Pass every part at the pass accuracy (95% by default) to unlock the next level. |
| **hone** | keybr-style. Picks your weakest key (lowest recent accuracy, then slowest) and builds a lesson around it. A strip of all keys and the keyboard are coloured by your recent accuracy. |
| **react / bash** | Full snippets. Press Enter at line ends; indentation is filled in for you. |
| **custom** | Paste up to 200,000 characters. It is split into pages and your place is saved. |
| **stats** | Speed and accuracy over time, keyboard heatmaps for both layers, a per-key table with what you most often type instead, and export / import. |

Keys: <kbd>tab</kbd> new text or retry, <kbd>enter</kbd> continue from results, <kbd>ctrl</kbd>+<kbd>backspace</kbd> delete a word. Esc does nothing in the app because it is the Symbols layer key.

## Keymap assumptions

- `(` `)` `~` `|` are taught at their home-row positions (F, J, G, H). The duplicates on O, P, Z and / are drawn dashed.
- Hints assume you hold the layer key on the opposite hand: `'` for left-hand symbols, Esc for right-hand ones.
- ` - = are taught at their Symbols-layer positions, even though they also exist on the base layer.

The layout lives in `src/data/keymap.ts`. Update it there if the firmware keymap changes.

## Layout

- `src/data/`: keymap, level plan, code fragments and snippets
- `src/lib/engine.ts`: typing state and results (pure functions)
- `src/lib/generate.ts`: drill generators (same-finger runs avoided, each group typed twice)
- `src/lib/store.ts`: loading/saving, per-key stats, weakness score, heatmap colours
- `store-plugin.ts`: the Vite server endpoints that read and write `data/`
- `src/views/`: one component per mode

## Data

Everything is saved as JSON in `data/`:

| File | Contents |
| --- | --- |
| `stats.json` | Test history (newest 5,000), per-key accuracy/speed/mistypes for the 32 tracked symbols, and level progress |
| `settings.json` | Settings panel values |
| `custom.json` | Your custom text and current page |
| `ui.json` | Last mode, level and part |

Each change is written straight away (to a temp file, then renamed). If a save fails, a red banner appears and the app retries every 5 seconds. If a file can't be read, the app shows an error instead of starting, so it never overwrites your data with defaults. If another tab or device saved a file after this one loaded it, the save is refused and a banner asks you to reload, so one window never erases another's tests. Settings has buttons to reset level progress and statistics separately.

`SYMTYPE_DATA_DIR=/some/folder npm run dev` points the server at a different folder (handy for testing).
