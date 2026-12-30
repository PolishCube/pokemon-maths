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
- **By Pokémon** reveals a maths sign the first time you meet each Pokémon. A **?** in the **Pokédex** means the sign is still a surprise. **Auto** varies the numbers to help you solve about 4 out of 5 problems.
- In **Settings** you can practise one operation, cycle through all four with **Mixed** or set a number limit of 5, 10, 20, 50 or 100. Switching back to **By Pokémon** restores each Pokémon’s saved sign.
- Pick a destination on the **Map** or choose a particular Pokémon in the **Pokédex**. Half-finished catches keep their hearts.
- In **Park**, tap the folded map to see the whole island, then tap a place to explore it. Swipe in any direction or jump to the **Meadow**, **Pond**, **Oasis** or **Ridge**. Zoom with **+** and **−**.
- Pokémon take turns exploring and rest between trips. Walkers use the bridges and follow the banks and flat paths around the mountains. You can still tap a Pokémon as it passes behind a tree.
- Tap any Pokémon and choose **Eat** to follow it to a snack. Pond Pokémon share five seaweed beds. Watch Slowpoke walk to the inlet, or look for Articuno and Dragonite on opposite sides of the bed by the waterfall.
- Choose **Drink** in the Meadow, Oasis or Ridge, or **Shade** in the Meadow or Oasis. Tap the same activity again to send the Pokémon home. With animations off, it arrives instantly.
- Look for families near each other along the river, under the oak and around the rocky headland. Each Pokémon keeps its spot as your collection grows. Tap one to check its level and train it. Choose **Visit** from a caught Pokémon’s Pokédex entry to go straight to it.
- To clear your collection, choose **Settings → Reset progress → Reset game**. This keeps your preferences.
- With a keyboard, use the number keys 1–4 to pick an answer by position. Press H for a hint, M for the map, D for the Pokédex, P for the park, R to read the question and Esc to close a window.

## How the challenge grows

Pikachu starts with addition. Each other Pokémon gets its own sign the first time you encounter it, whether in the wild or through the Pokédex. It keeps that sign through every training level and reload. Only **Reset progress** clears the collection’s signs.

Stronger Pokémon are more likely to ask for multiplication or division. All four signs are possible at every tier.

| Strength tier | Addition | Subtraction | Multiplication | Division |
| --- | --- | --- | --- | --- |
| 1 | 55% | 30% | 10% | 5% |
| 2 | 35% | 35% | 20% | 10% |
| 3 | 20% | 25% | 35% | 20% |
| 4 | 10% | 15% | 40% | 35% |

These are the starting odds. If a sign’s difficulty score falls below zero, the game gives it one third of its usual weight for new Pokémon until that score recovers. Signs already saved stay the same.

**Auto** draws a new number range for each problem. After the opening sum, each operation starts with a 25% chance of numbers up to 5, a 50% chance of numbers up to 10 and a 25% chance of numbers from 11 to 20. The Pokédex shows the typical range once the sign is revealed. A retry or reload keeps the same problem.

The goal is **80% correct across the mix**. Each solved problem, including a successful retry, adds one point to that operation’s difficulty score. Two misses on a problem subtract four points. Four wins balance one loss. More wins shift the odds towards harder questions, while more losses bring back easier ones. Even at the easiest and hardest settings, at least 5% of draws use the neighbouring range.

Wild encounters, Pokémon you choose in the Pokédex and training in the Park share these four scores. The game saves them on this device. Unfinished problems and fixed number limits leave the scores unchanged. Resetting progress also resets Auto.

The number range applies to the total for addition and multiplication or the starting number for subtraction and division.

| Auto range | Example |
| --- | --- |
| 2–5 | 2 + 1 |
| 2–10 | 4 + 3 |
| 11–20 | 16 − 7 |
| 21–50 | 6 × 7 |
| 51–100 | 72 ÷ 9 |

Wild encounters are random. Auto favours uncaught Pokémon in your area whose [roster tier](roster.js) is close to your typical range. Every species can still appear, and even the last one left gets your own mix of questions. Each Pokémon keeps its usual two or three hearts.

## Updating an existing game

The game keeps every recorded sign. The previous release cleared a Pokémon’s sign when you filled its hearts. If the save no longer contains that sign or a question to recover it from, the next encounter sets it permanently.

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

The optional Chrome check requires installed Chrome. With Chrome and the repository history available, `node tests/upgrade.cjs` verifies the update from the previous offline release in a temporary profile. Add `--v2` through `--v7` or `--v9` to test older releases. `node tools/preview.cjs` rebuilds the icons and renders a contact sheet for checking all 151 entries.

## Credits

This is an unofficial fan-made educational game. Pokémon and its characters belong to their respective owners. All 151 character illustrations come from the player-supplied Red and Green sheet compiled by macuarrorro. The [art notes](docs/artwork.md) describe the sprite renderer and list the generated backgrounds. [Fredoka](https://github.com/google/fonts/tree/main/ofl/fredoka) is bundled under the [SIL Open Font License](art/OFL.txt) via [Fontsource](https://fontsource.org/fonts/fredoka).
