<div align="center">

# אותי אותי · Oti Oti

**בונים שורות, צוברים בונוס, גונבים מילים.**

*Build rows, collect bonuses, steal words.*

A Hebrew word game for two, played in the browser, in the spirit of the classic 90s DOS game **Bonus (בונוס)**.
Face a cunning cat, or a friend, on a retro board of bonus squares, wool balls and padlocks.

![Main menu](docs/screenshots/menu.png)

</div>

---

## The game

Two players share one board and take turns laying Hebrew words from a rack of seven tiles. Unlike Scrabble, words
never cross vertically: every word lives on its own row, and the fun comes from the bonuses and from stealing.

| | |
|---|---|
| **Bonus squares** | Double and triple letter or word scores, plus a diamond, on a board whose bonus layout is drawn fresh every game. |
| **The pot ("קופה")** | Every move adds a few points to a shared pot. Land a letter on a diamond and you take the whole thing. |
| **Word stealing ("גניבת מילה")** | Take a word your opponent played, add letters from your rack, rearrange them into a longer valid word, and it is yours. |
| **Wool balls ("כדורי צמר")** | A wild tile, our take on the joker. It stands for any letter, but is worth 0. Only in games between two people. |
| **Locks ("מנעולים")** | Each player has three padlocks (3, 3 and 5). Drop one on an empty square to block it for that many turns. It costs your whole turn, so use it wisely. |
| **Human or bot, per seat** | Human vs Bot, Human vs Human or even Bot vs Bot. Every rack is always visible, the cat's too: nothing is hidden at this table. |

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/setup.png" alt="Player setup"></td>
    <td width="50%"><img src="docs/screenshots/start.png" alt="Game start"></td>
  </tr>
  <tr>
    <td align="center"><sub>Pick a human or a bot (with a difficulty) for each seat.</sub></td>
    <td align="center"><sub>Every game opens with an announcement of who starts.</sub></td>
  </tr>
</table>

![The board](docs/screenshots/game.png)

<sub>The board: your rack on the right, the cat on the left, the pot and the clock around the edges.</sub>

### A cat that plays like a person

An unconstrained solver would find the best word every turn and steal everything in sight, which is no fun. The cat is
deliberately human-paced:

- It only plays words from the dictionary tiers its difficulty allows, so easy cats stick to everyday words.
- It picks from a small pool of good moves by weighted chance, rather than always taking the best one.
- It only *spots* a word to steal some of the time, and the odds fall as the anagram gets harder.
- It has a real thinking time (6, 8 or 10 seconds). Ideas come to it in random order, and you can press
  **"תחליט מהר!"** to make it decide right now, with the few ideas it has, so it plays worse.

### Learn as you play

The in-game **"איך משחקים?"** guide walks through the rules with live miniature boards.

![How to play](docs/screenshots/how-to-play.png)

---

## Run it

Everything runs in the browser. There is no backend, and no network calls while you play.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the Vitest suite once (`npm run test:watch` to watch) |
| `npm run lint` | Lint with oxlint |

## How it is built

**React + TypeScript + Tailwind CSS + Zustand + dnd-kit**, with sound effects played through `use-sound`.

The rules, the dictionary and the bot are pure TypeScript with no React in sight, which keeps them easy to test:

```text
src/
├── engine/       Rules, scoring, final-letter folding, stealing
├── bot/          The human-paced cat: tiers, thinking time, candidate pools
├── dictionary/   Loader and fast lookup for the word list
├── store/        Zustand store: turn lifecycle and UI state
├── audio/        Sound effects and the looping soundtrack
├── app/          App shell and the route table
├── screens/      One folder per route: menu, game, how-to-play
├── ui/           Components shared by several screens
├── styles/       Theme tokens and shared styles
└── data/         dictionary.json, generated offline
tests/            Vitest suite, mirroring src/ by layer
scripts/          build_dictionary.py, generate_sounds.py
```

### The dictionary

Words come from **Hspell**. Whether a word is *valid* is decided only by Hspell, but how *common* it is decides its tier,
using word counts from Hebrew subtitles:

| Tier | Meaning |
|---|---|
| 1 | Everyday words, known to any Hebrew speaker |
| 2 | Less common, richer vocabulary |
| 3 | Rare or dictionary-only words |

`scripts/build_dictionary.py` builds `src/data/dictionary.json` offline, once, so the browser just loads a static file.
Final letters (ך ם ן ף ץ) are folded to their base form everywhere, and are never shown in the UI.

### Sounds and music

The sound effects are synthesised from scratch by `scripts/generate_sounds.py` (no samples). The soundtrack,
"Tile-Clack Heist", was generated with Suno for this project.

---

## Credits and licenses

**אותי אותי** is a tribute to the 1993 game [Bonus](https://he.wikipedia.org/wiki/%D7%91%D7%95%D7%A0%D7%95%D7%A1_(%D7%9E%D7%A9%D7%97%D7%A7_%D7%9E%D7%97%D7%A9%D7%91)) (Matach), with a few twists of its own.
It is an independent project and is not affiliated with the creators of the original game.

- **[Hspell 1.4](http://hspell.ivrix.org.il/)** by Nadav Har'El and Dan Kenigsberg: the Hebrew word list. AGPL-3.0.
- **[FrequencyWords](https://github.com/hermitdave/FrequencyWords)** by Hermit Dave (from OpenSubtitles): word frequencies, used for the tiers. CC BY-SA 4.0.
- **"Tile-Clack Heist"**: the soundtrack, generated with [Suno](https://suno.com/).

Because the game ships data derived from AGPL and CC BY-SA sources, its source code is open too. The same credits are
available in the game, under "קרדיטים ורישיונות".
