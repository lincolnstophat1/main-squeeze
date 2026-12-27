# Long-term plan
Not started. In no particular order.
- **Family challenge:** everyone plays the same day and weather, then compares scores.
- **More to do while selling:** pour timing, combos and VIP customers.
- **Weekly special day:** one day a week with its own rule, such as a one-drink festival.
- **Place mastery:** up to 3 stars per place for selling there in person, so old places keep a purpose.
- **Income:** free to try, one purchase unlocks the full game, extra coins for sale if wanted. Child-safe ads allowed, see the Ads rule in `CLAUDE.md`.

## App store groundwork
The game side is built and hidden. Nothing is for sale on the website.
- The app wraps `package/` unchanged and sets `window.SQ_APP=1`.
- The app must provide `window.SQ_STORE` with `prices()`, `buy(id)` returning a receipt, and `restore()`.
- Products: `full`, `coins_s`, `coins_m`, `coins_l`. Coin packs are worth 2, 5 and 12 of the player's typical days.
- Free play covers the first two stands and Duck Pond Park (`FREE` in `engine.js`).
- A grown-up check (a times table question) comes before every purchase. Check each store's current rules for children's apps before release.
- Still needed: the app itself, store accounts, real billing, and checking receipts on a server.

## Game sites
Coolmath was considered and dropped, because it pays once. Chosen direction: sites that keep paying.
- **Order:** itch.io and Wavedash for early feedback, then CrazyGames. Poki wants to be the only website. Spawn games are made on Spawn. YouTube Playables is by invitation.
- Upload the same zip of `package/` to every site.
- CrazyGames allows ads only after its trial. When they accept the game, change `crazygames` to `light` in `src/settings.js`, rebuild and upload again.
- Choose the final name first. CrazyGames requires original names.

Ideas waiting for the owner: a one-tap quick start on game sites (CrazyGames wants players in the game at once), Wavedash achievements from our stickers, CrazyGames cloud saves (needs a privacy page change first).

## Known balance notes
- A skilled player ends up about 80 times richer than a careless one by day 60.
- The last helper and the café take more than 200 days to pay back.
