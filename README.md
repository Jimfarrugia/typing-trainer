# symtype

A typing trainer for my Silakka54 ([keymap](https://github.com/Jimfarrugia/zmk-config-silakka54-wireless)): the Symbols layer first, and prose keys too. Poimandres colours, monkeytype-style layout.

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
| **training** | Levels in the style of typingstudy, in two tracks with separate progress (switch with *symbols / text* in the bar). **symbols**: 22 levels; each adds a mirrored pair of keys (same finger, one per hand) and moves from isolated drills (`(( ))`, `f(f( j)j)`) to key groups, symbol-wrapped words, and real React/Bash lines. **text**: 28 levels; letters from the home row outward in mirrored pairs, then capitals, quotes, `:` `?` and numbers, drilled with real English words (made-up words until enough letters are known). Every level is open; parts you pass at the pass accuracy (95% by default) get a ✓, and a level is done when all its parts are. |
| **hone** | keybr-style, also with *symbols / text* tracks. Picks your weakest key (lowest recent accuracy, then slowest) and builds a lesson around it. A strip of the track's keys and the keyboard are coloured by your recent accuracy. Text Hone covers a–z, plus `;:'",./?` and digits, each switchable with the *+ symbols* and *+ numbers* toggles; capitals aren't tracked per key. |
| **react / bash** | Full snippets. Press Enter at line ends; indentation is filled in for you. |
| **custom** | Paste up to 200,000 characters. It is split into pages and your place is saved. |
| **stats** | Speed and accuracy over time, keyboard heatmaps for both layers, a per-key table with what you most often type instead (filtered to a track's keys when you filter by its mode), and export / import. |

Keys: <kbd>tab</kbd> new text or retry, <kbd>enter</kbd> continue from results, <kbd>ctrl</kbd>+<kbd>backspace</kbd> delete a word. Esc does nothing in the app because it is the Symbols layer key.

## Keymap assumptions

- `(` `)` `~` `|` are taught at their home-row positions (F, J, G, H). The duplicates on O, P, Z and / are drawn dashed.
- Hints assume you hold the layer key on the opposite hand: `'` for left-hand symbols, Esc for right-hand ones.
- ` - = are taught at their Symbols-layer positions, even though they also exist on the base layer.

The layout lives in `src/data/keymap.ts`. Update it there if the firmware keymap changes.

## Layout

- `src/data/`: keymap, level plans, code fragments, snippets and the English word list
- `src/lib/engine.ts`: typing state and results (pure functions)
- `src/lib/generate.ts`: drill generators (same-finger runs avoided, each group typed twice)
- `src/lib/store.ts`: loading/saving, per-key stats, weakness score, heatmap colours
- `store-plugin.ts`: the Vite server endpoints that read and write `data/`
- `src/views/`: one component per mode

## Data

Everything is saved as JSON in `data/`:

| File | Contents |
| --- | --- |
| `stats.json` | Test history (newest 5,000), per-key accuracy/speed/mistypes, and level progress (`level:part` for symbols, `tlevel:part` for text). Symbols and punctuation are measured in every mode; letters and digits only in text training, text hone and custom. |
| `settings.json` | Settings panel values |
| `custom.json` | Your custom text and current page |
| `ui.json` | Last mode, each view's track, and the level and part in each track |

Each change is written straight away (to a temp file, then renamed). If a save fails, a red banner appears and the app retries every 5 seconds. If a file can't be read, the app shows an error instead of starting, so it never overwrites your data with defaults. If another tab or device saved a file after this one loaded it, the save is refused and a banner asks you to reload, so one window never erases another's tests. Settings has buttons to reset level progress and statistics separately.

`SYMTYPE_DATA_DIR=/some/folder npm run dev` points the server at a different folder (handy for testing).
