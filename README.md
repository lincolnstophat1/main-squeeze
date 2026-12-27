# Main Squeeze

A 3D lemonade stand game with a Kid mode (coins, hints) and a Grown-up mode (dollars, taxes, loans). It works offline after one visit.

**Play:** https://lincolnstophat1.github.io/main-squeeze/

## What is where
| Folder | What it holds |
|---|---|
| top level | The live website. GitHub Pages serves these files. `index.html` and `sw.js` are generated, so don't edit them by hand. |
| `src/` | The game's source: `engine.js` (money, stock, customers), `gfx.js` (3D scene), `game.js` (screens), `style.css`, `body.html`, `build.js` |
| `tests/` | `economy.js` (plays hundreds of days, checks the books balance), `ui.js` (taps through the game), `offline.js` (full screen, no internet, saved progress) |
| `docs/` | Change log and long-term plan |
| `archive/` | Older zip packages, including the tablet app project |
| `CLAUDE.md` | Full reference: rules, design decisions, key numbers, known issues |

## Making a change
1. Edit files in `src/`.
2. Run `node src/build.js`.
3. Run `node tests/economy.js`, `node tests/ui.js` and `node tests/offline.js`. The last two need Playwright.
4. Commit and push to `main`. The website updates a few minutes later.

## Good to know
- Updates reach a device the next time the game is opened with internet, then show on the opening after that.
- Progress is stored on each device and is not part of this repository. Updates must keep old saves working.
- This repository is public. Never add signing keys, passwords or personal details.
