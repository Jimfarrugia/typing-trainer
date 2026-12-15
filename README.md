# symtype

A typing trainer for my Silakka54 ([keymap](https://github.com/Jimfarrugia/zmk-config-silakka54-wireless)): the Symbols layer first, and prose keys too. Poimandres colours, monkeytype-style layout.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # engine, generator and keymap checks
npm run build    # static site in dist/, ready to host anywhere
npm run serve    # build, then serve on your network at http://<this machine's IP>:4173
```

There is no server-side storage: each browser keeps its own data, so hosting the build publicly is safe. Open `npm run serve` by IP address; hostnames like `mypc.local` are blocked unless added to `preview.allowedHosts` in `vite.config.ts`.

## Modes

| Mode | What it does |
| --- | --- |
| **training** | Levels in the style of typingstudy, in two tracks with separate progress (switch with *symbols / text* in the bar). **symbols**: 22 levels; each adds a mirrored pair of keys (same finger, one per hand) and moves from isolated drills (`(( ))`, `f(f( j)j)`) to key groups, symbol-wrapped words, and real React/Bash lines. **text**: 28 levels; letters from the home row outward in mirrored pairs, then capitals, quotes, `:` `?` and numbers, drilled with real English words (made-up words until enough letters are known). Every level is open; parts you pass at the pass accuracy (95% by default) get a ✓, and a level is done when all its parts are. |
| **practice** | Pick the keys you want, also with *symbols / text* tracks. Click keys on the layer map, or type them; shift-click a base key for its capital or shifted mark. Enter starts a lesson in the same parts as a training level, built around your picks. A lone bracket brings its partner, since bracket words need both. Text lessons use every letter with your picks weighted in, so the words stay real. |
| **hone** | keybr-style, also with *symbols / text* tracks. Picks your weakest key (lowest recent accuracy, then slowest) and builds a lesson around it. A strip of the track's keys and the keyboard are coloured by your recent accuracy. Text Hone covers a–z, plus `;:'",./?` and digits, each switchable with the *+ symbols* and *+ numbers* toggles; capitals aren't tracked per key. |
| **react / bash** | Full snippets. Press Enter at line ends; indentation is filled in for you. |
| **custom** | Paste up to 200,000 characters. It is split into pages and your place is saved. |
| **stats** | Speed and accuracy over time, keyboard heatmaps for both layers, a per-key table with what you most often type instead (filtered to a track's keys when you filter by its mode) |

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
- `src/lib/store.ts`: loading/saving, backups, per-key stats, weakness score, heatmap colours
- `src/views/`: one component per mode

## Data

Everything is saved in the browser's localStorage, under these keys:

| Key | Contents |
| --- | --- |
| `symtype:stats` | Test history (newest 5,000), per-key accuracy/speed/mistypes, and level progress (`level:part` for symbols, `tlevel:part` for text). Symbols and punctuation are measured in every mode; letters and digits only in text training, text hone and custom. |
| `symtype:settings` | Settings panel values |
| `symtype:custom` | Your custom text and current page |
| `symtype:ui` | Last mode, each view's track, the level and part in each track, and the practice keys picked in each track |

Data stays in the one browser (and origin) it was saved in; clearing site data erases it. **export data** in settings downloads everything as one JSON file; **import data** replaces the stored keys with a file's and reloads. Exports from older versions (stats and settings only) can still be imported.

Each change is saved straight away. If a save fails (storage full or blocked), a red banner appears. If stored data can't be read, the app shows an error instead of starting, so it never overwrites your data with defaults. If another tab saves while this one is open, this tab stops saving and asks you to reload, so one tab never erases another's tests. Settings has buttons to reset level progress and statistics separately.
