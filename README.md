# PokéMaths

[Play PokéMaths](https://polishcube.github.io/pokemon-maths/)

Catch Pikachu in Sunny Meadow, explore Sunset Bay and visit Crystal Peak. Each correct answer earns a heart. Fill two or three hearts to catch a Pokémon or train it up a level. Visit your catches in **Park** to see them roaming, swimming and flying.

## On iPhone

Open the [game](https://polishcube.github.io/pokemon-maths/) in Safari. Use **Share → Add to Home Screen**, turn on **Open as Web App** if offered and tap **Add**. See [Apple’s iPhone guide](https://support.apple.com/en-au/guide/iphone/iph42ab2f3a7/ios).

Open the installed game online once. Check **Settings** for “Ready to play offline.” Progress and settings stay in the current browser or installed app. Safari and the Home Screen app can have separate saves. Clearing site data can remove them.

## How to play

- Each question gives you one try and one retry. After two misses the answer appears. Choose **Next question** to continue. You keep any hearts you already earned.
- Tap **Hint** to count dots for adding and taking away, count equal groups for multiplication or share dots into baskets for division. Division always gives a whole number.
- Tap the speaker to read the question aloud with your device’s speech service. Available voices vary by device.
- **By Pokémon** and **Auto** give each Pokémon its own operation and difficulty. Look for the sign in the **Pokédex** and tap an entry for its range and hearts. **Settings** also lets you practise one operation, cycle through all four with **Mixed** or choose a limit of 5, 10, 20, 50 or 100.
- Pick a destination on the **Map** or choose a particular Pokémon in the **Pokédex**. Half-finished catches keep their hearts.
- In **Park**, tap the folded map to see the whole island, then tap a place to explore it. Swipe in any direction or jump to the **Meadow**, **Pond**, **Oasis** or **Ridge**. Zoom with **+** and **−**.
- Look for families near each other along the river, under the oak and around the rocky headland. Each Pokémon keeps its spot as your collection grows. Tap one to check its level and train it. Choose **Visit** from a caught Pokémon’s Pokédex entry to go straight to it.
- To clear your collection, choose **Settings → Reset progress → Reset game**. This keeps your preferences.
- With a keyboard, use the number keys 1–4 to pick an answer by position. Press H for a hint, M for the map, D for the Pokédex, P for the park, R to read the question and Esc to close a window.

## How the challenge grows

The [roster](roster.js) assigns one operation and a game difficulty to each species. These tiers are specific to PokéMaths. In automatic play the range applies to the total for addition and multiplication, or the starting number for subtraction and division.

| Tier | Hearts | Number range | Example |
| --- | --- | --- | --- |
| 1 | 2 | 2–10 | Pikachu · 4 + 3 |
| 2 | 2 | 11–20 | Ivysaur · 16 − 7 |
| 3 | 3 | 21–50 | Raichu · 6 × 7 |
| 4 | 3 | 51–100 | Mewtwo · 72 ÷ 9 |

The highest tier includes carrying, borrowing and larger times tables. A correct answer on the retry earns the same heart as a first-try answer.

## Updating an existing game

Open the game online. It checks for updates at launch, when you return or reconnect, and every 15 minutes while visible. A notice appears before the game reloads. You can finish your catch or search or choose **Later**. If progress could not be saved, the game stays open.

If you still see an older version, choose **Settings → Refresh game files**. For older installations without this button, open the [update page](https://polishcube.github.io/pokemon-maths/update.html) in the same browser. A refresh keeps your catches, levels, hearts, questions, retries and settings. Leave the browser’s site data intact. A failed download leaves the previous offline copy available.

Upgrading from the earlier three-heart game keeps completed levels. An unfinished two-out-of-three catch on a species that now takes two hearts becomes one out of two, so it still needs one more answer. This older save starts a fresh question in **By Pokémon** and **Auto**.

## Local development

Run `node tools/serve.cjs` and visit [the local game](http://127.0.0.1:8087/pokemon-maths/). The site uses native modules and a service worker. All game assets are in this repository. GitHub Pages publishes the root of `main`. Update the file list and increment the cache version in `sw.js` when publishing changes.

Use Node.js 24 with Playwright to test. The checks use a temporary profile, exercise the phone layout, cut the connection to the local server for offline play, and write screenshots to `tests/bin`.

```sh
npm install
npx playwright install webkit
npm test
node tests/phone.cjs --chrome
node tests/phone.cjs https://polishcube.github.io/pokemon-maths/
```

Run `node tests/updates.cjs` with Chrome or add `--webkit` to simulate an update during play, a failed download, a manual refresh and a storage failure in a temporary browser profile.

The optional Chrome check requires installed Chrome. With Chrome and the repository history available, `node tests/upgrade.cjs` verifies the update from the previous offline release in a temporary profile. Add `--v4`, `--v3` or `--v2` to test older releases. `node tools/preview.cjs` rebuilds the icons and renders a contact sheet for checking all 151 entries.

## Credits

This is an unofficial fan-made educational game. Pokémon and its characters belong to their respective owners. All 151 character illustrations come from the player-supplied Red and Green sheet compiled by macuarrorro. The [art notes](docs/artwork.md) describe the sprite renderer and list the generated backgrounds. [Fredoka](https://github.com/google/fonts/tree/main/ofl/fredoka) is bundled under the [SIL Open Font License](art/OFL.txt) via [Fontsource](https://fontsource.org/fonts/fredoka).
