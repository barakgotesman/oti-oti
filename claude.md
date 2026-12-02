# CLAUDE.md — "אותי אותי" (Oti Oti)

## Project Overview

**"אותי אותי"** is a **desktop-first Hebrew browser word game** (`oti-oti`) inspired by the classic 1990s DOS game **"Bonus" (בונוס)**, which adapts **"Scrabble" (שבץ-נא)** mechanics into a separate-row layout without vertical cross-word intersections, complete with bonus cells, pot/score accumulation ("קופה"), tile racks ("מחסן"), and word stealing ("גניבת מילה").

* **Title & Tagline:** **אותי אותי** — *"בונים שורות, צוברים בונוס, גונבים מילים."*
* **Repository / Slug:** `oti-oti`
* **Language & Direction:** Hebrew (`he`), full `dir="rtl"` layout and typography.
* **Target Platform:** Desktop browsers first (wide viewport, drag-and-drop via `@dnd-kit/core` plus click/keyboard interactions).
* **Architecture:** **Pure Client-Side** (`React` + `TypeScript` + `Tailwind CSS` + `Zustand` + `@dnd-kit/core` + `use-sound`). **No backend server** is required for gameplay, dictionary validation, or bot turns.
* **Offline Build Tooling:** A local **Python** preprocessing script (`scripts/build_dictionary.py`) builds a static 3-tier Hebrew dictionary JSON file from **Hspell** and Hebrew corpus frequency counts prior to running or building the web app.

---

## Core Game Mechanics, Retro Joy & Design Direction

### Mechanics Inspired by "Bonus" (בונוס) vs. Standard Scrabble ("שבץ-נא")
* **Separate Horizontal Rows, No Vertical Intersections:** Players build words on separate row lanes without interlocking vertical crossword words.
* **Board Filling, Bonus Tiles & Pot ("קופה"):** Players fill rows/slots, activate bonus multipliers/cells, grow score totals/pot ("קופה"), and draw tiles while managing their rack ("מחסן").
* **Word Stealing ("גניבת מילה"):** A signature mechanic where a player takes an existing word played on the board, adds letters from their rack, and rearranges/anagrams the letters into a longer valid Hebrew word.
* **Player setup:** "משחק חדש" opens `PlayerSetupDialog` where each of the two seats is a **Human** (with a name) or a **Bot** (with a difficulty), so the game can be Human vs Bot, Human vs Human or Bot vs Bot. The setup (`store/setup.ts`: `GameSetup`, `seatName`, `soleHuman`, `botConfigFor`) is saved with the game and remembered for the next one. Seat 0 is the right panel, seat 1 the left; each shows a human panel (rack, live only on its turn) or a bot panel (cat, rack, thinking meter). **Every rack is always visible, a bot's too: nothing is hidden at this table.**. Never hardcode "player 0 = human": ask the setup. A lone human is addressed in second person ("הנחת"); everyone else by name. The second cat in Bot vs Bot is called חתולון and tinted differently.
* **Game-start announcement:** when a game begins, `StartDialog` appears in the middle of the screen saying who opens (second person for a lone human, otherwise by name) and who plays whom. The game, including a bot that opens, waits for it to be dismissed (`announcing` in the store). Wording: pure `summarizeStart` in `screens/game/gameStart.ts`.
* **One window style for every dialog:** all windows and modals use the shared `.win` / `.win__title` classes in `styles/base.css` (candy-stripe frame in `--stripe-a`/`--stripe-b`, lit navy panel with scanlines, beveled gold title bar, hard shadow). Never restyle a dialog's frame locally. A window may only pick a colour theme (`winClass(theme)` / `<Modal theme>` from `ui/winThemes.ts`) and change its content. **Colours carry meaning, never variety:** blue (default) = utility windows (how-to-play, legend, letters table, credits, setup, a tie, a lock); green = good news (game start, a win, a turn that scored); red = bad or sad news (a loss, a wasted turn such as pass/exchange). Don't add colours or colour windows arbitrarily.
* **Happy jingle:** when the player scores with a word, `happy.wav` plays after the move's usual sound and the soundtrack pauses for its length (`holdMusic` in `audio/sfx.tsx`), then fades back in.
* **After-turn popup:** after every move a retro popup (`AfterTurnDialog`) appears beside the board on the mover's side (the cat on the left, the player on the right). It says what they did, shows the points earned and has the mover's character (the cat mascot, or `PlayerAvatar` for the player). It never blocks play: it closes with "המשך" or after a few seconds. Its wording is the pure `summarizeTurn` in `screens/game/afterTurn.ts`.
* **Wool balls ("כדורי צמר"):** the wild tile, our take on the "Bonus" joker. Only when **both seats are human** the bag holds `WOOL_BALLS` (2) of them; against a cat or in Bot vs Bot there are none (`startGame` passes the count to `createGame`). A wool ball is a `Tile` with `wild: true`, worth 0 points; it shows a `WoolIcon` in the rack, and when it is put on a square `WoolDialog` asks which letter it stands for (`choosingWool` / `chooseWool` in the store, `bindWool` in `engine/tiles.ts` makes the `bound` tile). It is validated in `checkMove` and keeps its letter if stolen or moved.
* **Locks ("מנעולים"):** Each player starts with three locks (`LOCK_VALUES` = 3, 3, 5). Locks are drawn as SVG padlocks with their number, and are dragged from the hand onto any **empty** board square (bonus pedestals included, but not before the first word is down). Placing one costs the whole turn (no word, score or draw). While a square is locked no letter can land on it, which blocks extending, completing or stealing a word through it. A lock of value N holds for the next N turns of either player. The bot uses locks too, scaled by `lockUseChance`, `lockTargetSkill` and `lockPlayCeiling` in `BotDifficultyConfig`.

### Design Direction, Retro 90s DOS Joy & Tactile Atmosphere
* **Nostalgic 90s DOS Joy (Warm, Playful, Tactile):** Evoke the pure fun, charm, and excitement of classic 90s Israeli PC/DOS games like *"Bonus"*—warm, colorful, and inviting rather than sterile, corporate, or overly minimalist.
* **Tactile Tiles & Board Presence:** Letter tiles should feel physical and chunky—warm ivory/wood or classic EGA/VGA-inspired cream-and-amber surfaces with crisp dark Hebrew lettering, subtle beveled edges, and satisfying hover/drag lift shadows.
* **"אותי אותי" Visual Motif:** Design the logo/header around playful Hebrew letter tiles (e.g., two bouncy stylized tiles reading **אותי** and **אותי** with corner point badges) paired with a vibrant, well-structured desktop RTL board layout.
* **Joyful Micro-Interactions & Visual Celebrations:** Reward every action with lively, snappy visual feedback—tile bounce on placement, glowing highlights when unlocking bonus cells or filling a row, sparkling score popups into the pot ("קופה"), and a dramatic, playful steal animation when snatching and rearranging an opponent's word.
* **Modular Styling:** Use **Tailwind CSS** with clean, modular components and semantic design tokens/classes—avoid bloated inline class strings or ad-hoc CSS hacks inside game engine or UI logic.
* **Upbeat Sound Effects (`use-sound` / Howler.js):** Pair the visuals with responsive tactile audio via `use-sound`—tile clack on pickup and grid snap, gentle buzzer on invalid words, cheerful chimes on bonus triggers, and celebratory fanfare on word steals—with a quick mute toggle in the top bar.

---

## Core Architecture: The Three Layers

Keep game rules, dictionary lookups, and bot decision logic inside **pure TypeScript modules** decoupled from React components. Use **Zustand** as the state store orchestrating UI state and pure engine transitions.

```text
oti-oti/
├── src/
│   ├── engine/               # Layer 2: Pure TypeScript rules, scoring, final-letter normalization, stealing
│   ├── bot/                  # Layer 3: Human-paced, frequency- and probability-bounded bot AI
│   ├── dictionary/           # Layer 1 & 2 client loader & fast lookup structures
│   ├── store/                # Zustand state store & turn lifecycle actions
│   ├── audio/                # use-sound hook wrappers & sound effect mapping
│   ├── app/                  # App.tsx (providers + splash gate) and routes.tsx (the route table)
│   ├── screens/              # One folder per route (UI layer, see "Where UI code goes")
│   │   ├── menu/             #   `/`  MainMenuScreen, LoadingScreen, BigLogo, TitleBoard, menu.css
│   │   ├── game/             #   `/game`  GameScreen, Board, Rack, BotPanel, GameOverDialog, hud/, dialogs/, hooks, game.css
│   │   └── how-to-play/      #   `/how-to-play`  HowToPlayScreen, MiniBoard, howToExamples.ts, how-to-play.css
│   ├── ui/                   # Components shared by 2+ screens: Tile, PixelIcon, Mascot, CreditsDialog, premiums.ts, useEscape
│   ├── styles/               # index.css (Tailwind + theme tokens) + shared base.css, tiles.css, animations.css
│   └── data/
│       └── dictionary.json   # Layer 1 output: Generated offline by Python script
├── tests/                    # Vitest suite, mirrors src/ by layer (see "Tests"); never put tests inside src/
│   ├── helpers.ts            #   shared fixtures: tiny dictionary, fixed layout, board/state builders
│   ├── engine/  bot/  store/  screens/   # one folder per src layer, one *.test.ts per topic
├── scripts/
│   └── build_dictionary.py   # Layer 1 offline pipeline: Hspell + corpus frequency -> 3-tier JSON
└── CLAUDE.md
```

### Where UI code goes

Everything React lives in `app/`, `screens/` and `ui/`; the layers above never import React components.

1. **One folder per route** under `screens/<name>/`; its entry file is `<Name>Screen.tsx`. Anything used by only that screen (components, hooks, static data, CSS) lives inside its folder.
2. **Promote to `ui/` only when a second screen needs it.** `ui/` never imports from `screens/`, and screens never import from each other. `app/` may import screens (it composes them).
3. **Screen components stay thin.** Side effects go in `use<Thing>.ts` hooks and derived values in hooks next to the screen (e.g. `useGameEffects.ts`, `useBoardDerived.ts`); rules and scoring stay in `engine/`, state transitions in `store/`.
4. **One component per file**, named after the component (tiny private helpers may share a file). Static text/data tables are `.ts` files, not JSX files. Split a file once it grows past roughly 250 lines or mixes unrelated concerns.
5. **CSS follows the same split:** each screen imports its own `*.css` from its entry file; styles shared by several screens (tokens, windows/buttons, tiles/board cells, keyframes) live in `styles/`. Class prefixes stay per screen (`.menu__`, `.game__`, `.howto`, `.pp__`).
6. **Dependency direction:** `app → screens → ui → store/audio → engine/bot/dictionary`. Nothing in `engine/`, `bot/` or `dictionary/` imports React or the store.
7. When you add a screen: new folder + `<Name>Screen.tsx` + route in `app/routes.tsx` + a line in the tree above.

### Layer 1: Dictionary & Frequency Tiering (Data & Tiering Layer)
This layer defines **which Hebrew words exist in the game** and **how common they are in Hebrew**.

* **Offline Preprocessing (Before Runtime):** A local Python script (`scripts/build_dictionary.py`) loads standard Hebrew words from **Hspell**, filters out unwanted entries, and cross-references them against Hebrew corpus occurrence counts (such as a Hebrew Wikipedia dump or an existing Hebrew word frequency list).
* **3 Frequency Tiers:**
  * **Tier 1 (Everyday / High Frequency):** Common words familiar to everyday Hebrew speakers.
  * **Tier 2 (Rich / Moderate Frequency):** Less common, literary, or broader vocabulary words.
  * **Tier 3 (Rare / Archaic / Low Frequency):** Rare or dictionary-only words with very low or zero corpus counts.
* **Quantitative Thresholds (Logarithmic / Percentiles):** Use logarithmic scaling (such as `log10(count + 1)`) or corpus percentiles rather than guesswork, and inspect word samples from each tier so thresholds remain easy to tune in configuration.
* **Client Runtime Loading:** Export the result into a compact static JSON file (`src/data/dictionary.json`) loaded once into browser memory (`Set` / `Map` / prefix structure) with zero backend or live LLM calls during play.

### Layer 2: Hebrew Validation, Normalization & Morphological Scope
This layer checks **whether a played or stolen word is valid** and **how Hebrew letters and word forms behave on the board**.

* **Deterministic Word Validation at Runtime:** Validate candidate words against the loaded in-memory dictionary in near-$O(1)$ time. Never use live LLM calls during turns, avoiding hallucinations and latency.
* **Final Letters Normalization (מנצפ"ך):** Normalize and handle final Hebrew letter forms (`ך`, `ם`, `ן`, `ף`, `ץ`) consistently across rack tiles, word placement, anagramming/stealing, and score calculation. **Never show final forms in the UI:** tiles, words, the move log and messages always display the base letter (`כ מ נ פ צ`), even at the end of a word; only the algorithm folds them via `normalize`.
- **Role of `DictaBERT` (Offline Morphological Helper vs. Live Validation):**
  - `DictaBERT` is trained on Hebrew and performs **morphological analysis**—breaking down prefixes, identifying grammatical structure, or finding base forms (lemmas)—**not** counting word frequency or serving as the real-time word validator during a turn.
  - Keep any `DictaBERT` or morphological analysis strictly in **offline data preparation scripts** if used (for example, understanding grammatical/base forms or cleaning dictionary entries ahead of time), never running heavy models in-browser during gameplay. Players place complete words on rows, while corpus occurrence counts drive frequency tiering.
  - Speech models (`Whisper` / `ivrit`) are out of scope unless voice features are added later; gameplay audio uses **`use-sound`**.

### Layer 3: Fair, Human-Like Bot Behavior (Algorithmic Constraints)
An unconstrained solver will instantly find optimal words and steal every opponent word, making the game unfair and frustrating. Enforce human-like limits inside the TypeScript bot engine via `BotDifficultyConfig`:

* **Tier Restriction (`maxDictionaryTier`):** Lower and medium difficulties restrict the bot primarily to Tier 1 (and limited Tier 2), preventing sudden obscure Tier 3 plays.
* **Bounded Search & Probabilistic Selection (`topCandidatePoolSize`):** Cap candidate evaluation and choose via weighted randomness rather than always picking the highest-scoring move (`argmax`).
* **Selective Word-Steal Awareness (`stealDetectionChance`, `maxAnagramComplexity`):** Stealing and anagramming opponent words is cognitively demanding for humans. Give the bot a configurable probability of spotting steal opportunities and cap anagram/added-letter complexity on lower difficulties.
* **Real Thinking Time (`thinkingTimeMs`, `thoughtCoverage`):** The bot has a real-time limit per turn (6s easy, 8s medium, 10s hard). It only knows the moves it had time to think of: ideas arrive in random order, quickly at first, and `thoughtCoverage` caps the share of all moves it can ever spot. All other limits above still apply on top. The player can press "תחליט מהר!" to make it decide immediately with the few ideas it has, so it plays worse. The decision logic lives in `bot/search.ts` (`planBotTurn`, `decideBotMove`) and `bot/thinking.ts`; the timer and the hurry action live in the store.

---

## Initial Offline Python Dictionary Builder (`scripts/build_dictionary.py`)

Local Python pipeline that reads an Hspell word list and a Hebrew word frequency map (`word -> count`), assigns frequency tiers (`1`, `2`, `3`), and outputs `src/data/dictionary.json`:

```python
import argparse
import json
import math
import re
from pathlib import Path

HEBREW_WORD_RE = re.compile(r"^[\u05d0-\u05ea]{2,15}$")


def load_hspell_words(path: Path) -> set[str]:
    words: set[str] = set()
    for line in path.read_text(encoding="utf-8").splitlines():
        token = line.strip().split()[0] if line.strip() else ""
        if HEBREW_WORD_RE.match(token):
            words.add(token)
    return words


def load_frequencies(path: Path) -> dict[str, int]:
    data = json.loads(path.read_text(encoding="utf-8"))
    return {str(k): int(v) for k, v in data.items() if int(v) > 0}


def assign_tier(count: int, tier1_log_min: float, tier2_log_min: float) -> int:
    log_score = math.log10(count + 1)
    if log_score >= tier1_log_min:
        return 1
    if log_score >= tier2_log_min:
        return 2
    return 3


def main() -> None:
    parser = argparse.ArgumentParser(description="Build 3-tier Hebrew dictionary JSON for 'אותי אותי' from Hspell.")
    parser.add_argument("--hspell", type=Path, required=True, help="Path to Hspell word list text file")
    parser.add_argument("--freqs", type=Path, required=True, help="Path to JSON mapping word -> frequency count")
    parser.add_argument("--out", type=Path, default=Path("src/data/dictionary.json"), help="Output JSON path")
    parser.add_argument("--tier1-min-log", type=float, default=2.5, help="Min log10(count+1) for Tier 1")
    parser.add_argument("--tier2-min-log", type=float, default=1.0, help="Min log10(count+1) for Tier 2")
    args = parser.parse_args()

    hspell_words = load_hspell_words(args.hspell)
    freqs = load_frequencies(args.freqs)

    entries: dict[str, dict[str, int]] = {}
    for word in sorted(hspell_words):
        count = freqs.get(word, 0)
        tier = assign_tier(count, args.tier1_min_log, args.tier2_min_log)
        entries[word] = {"tier": tier, "freq": count}

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(entries, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {len(entries)} words to {args.out}")


if __name__ == "__main__":
    main()
```

---

## Tests

* **Location:** every test lives under the top-level `tests/` folder, in a subfolder that mirrors the `src/` layer it covers (`tests/engine/`, `tests/bot/`, `tests/store/`, `tests/screens/<screen>/`). Never add `*.test.ts` files inside `src/`, so the shipped source stays free of test code and each layer's tests are easy to find.
* **One file per topic,** named for what it checks (`locks.test.ts`, `stealing.test.ts`), not one big file per layer. Split a file once it grows past a few hundred lines.
* **Shared fixtures** (the tiny test dictionary, the fixed board layout, `put`, `stateWith`, `tile(s)`, `at`) live in `tests/helpers.ts`; import them with `from '../helpers'` (adjust depth) and don't redefine them per file.
* **Imports from the app** use the `@/` alias for `src/` (for example `import { applyMove } from '@/engine/rules'`), configured in `vite.config.ts` and `tsconfig.app.json`.
* **What to test:** the pure layers (`engine/`, `bot/`, `dictionary/`, pure helpers like `screens/game/botMood.ts`) with plain unit tests. Keep seeded randomness (`mulberry32`) so results are reproducible. UI components are verified by running the app, not unit-tested.
* **Commands:** `npm test` runs the suite once, `npm run test:watch` watches. The suite must pass together with `npm run lint` and `npm run build` before a change is done.

## Coding & Engineering Standards

* **Strict TypeScript:** Enable strict mode; model board cells, tiles, bonus types, rows, moves, steal actions, and `BotDifficultyConfig` explicitly.
* **Clean & Modular Code:** Keep logic separated into small, focused modules. Do not embed game rule calculations or bot search loops inside React JSX components.
* **No Mock/Fabricated Data in Production Paths:** Wire UI and state to real engine types and generated dictionary data.
* **RTL & Desktop Layout First:** Use `dir="rtl"`, logical spacing/alignment, responsive desktop grid sizing, and `@dnd-kit/core` drag-and-drop interactions.
* **JSDoc on every function:** Every function — exported or internal, including React components, hooks, store actions, engine/bot helpers and Python script functions (docstrings there) — gets a JSDoc comment (`/** ... */`) directly above it. State what it does and why it exists, document each non-obvious `@param` and the `@returns`, and note side effects or `@throws` where relevant. Keep it short and in English; don't just restate the function name. Update the comment whenever the function's behavior changes. Applies to all new and modified code; existing undocumented functions get comments when touched.

---

## Licenses & Credits

The game ships data derived from copyleft sources, so the public site must credit them and offer the source. (This is a working summary, not legal advice; re-check before a public release or any commercial use.)

| Material | Used for | License | Obligation |
|---|---|---|---|
| **Hspell 1.4** (Nadav Har'El, Dan Kenigsberg) | Word list → `src/data/dictionary.json` | **AGPL-3.0** | Keep copyright/license notice; offer the corresponding source to every user of the web app (so the game code is published under AGPL too) |
| **FrequencyWords** by Hermit Dave (OpenSubtitles-derived), `content/2018/he` | Frequency tiers | **CC BY-SA 4.0** (content) | Attribute; share derived data under the same license |
| **Heebo**, **Secular One** (Google Fonts) | Typography | SIL OFL 1.1 | Credit; OFL fonts may not be sold standalone |
| React, Vite, Tailwind CSS, Zustand, dnd-kit, use-sound / Howler.js | App code | MIT | Keep license notices (bundled automatically in `package-lock` deps) |
| **Bonus (בונוס)**, Matach 1993 | Inspiration only (layout, theme) | Copyrighted | Do not ship its screenshots, sprites or sounds. `src/refs/` is local reference material and stays git-ignored. Say it is an independent tribute, not affiliated |
| Sound effects, pixel sprites, tile art | In-game assets | Original, made for this project (`scripts/generate_sounds.py`, `src/ui/PixelIcon.tsx`) | None |
| **"Tile-Clack Heist"** soundtrack (`public/music/soundtrack.mp3`) | Looping background music | Generated with **Suno** for this project | Follow Suno's terms: commercial use needs a paid plan active when the track was generated; credit Suno in the credits dialog |

* **The web app must show credits:** a "קרדיטים ורישיונות" dialog (`src/ui/CreditsDialog.tsx`) reachable from the main menu and from the in-game footer, listing every row above with its license and link, plus a **"קוד המקור"** link to the GitHub repository (the AGPL source offer).
* **Keep it in sync:** whenever a dataset, font, library or asset is added/removed, update both the table above and the `CREDITS` list in `CreditsDialog.tsx` in the same change.
* **Before publishing:** add a `LICENSE` file (AGPL-3.0) and a `NOTICE`/credits file to the repo, keep `data-raw/SOURCE.txt` accurate about how the dictionary was built, and make sure no copyrighted reference material (e.g. `src/refs/`) is tracked in git.

---

## Git Workflow

* **Remote:** `origin` → `https://github.com/barakgotesman/oti-oti.git`
* **Do NOT commit or push unless the user explicitly asks.** Not after finishing a feature, not at the end of a session, not "to be safe". Leave all changes uncommitted in the working tree until the user says to commit and/or push. Staging, committing, pushing, branch creation and any history rewrite all wait for that explicit request. When asked, commit only what was requested and ask before pushing if the request only said "commit".
* Connecting or inspecting the remote (`git remote -v`, `git status`, `git diff`) is fine.