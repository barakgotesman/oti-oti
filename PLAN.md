# PLAN.md — אותי אותי (Oti Oti)

Goal: a playable POC as fast as possible, then layer in the full CLAUDE.md vision.
Each version is a shippable, playable milestone. Don't start vN+1 until vN runs in the browser.

Environment: Node 26, Python 3.11, empty repo (only `claude.md`), not a git repo yet.

## Assumptions to confirm (rules in CLAUDE.md are loose)

These are my defaults. Tell me which ones are wrong before v0.2.

1. **Rows:** each player has N horizontal rows (default 5), each up to 8 cells. A row holds exactly one word. No vertical interaction.
2. **Turn:** place tiles from the rack into one row to form a valid word, or extend or replace a row, then draw back to 7 tiles.
3. **Bonus cells:** fixed cells in each row (e.g. x2 letter, x3 letter, x2 word). Filling them triggers the bonus.
4. **Pot (קופה):** shared pool that grows with each play and pays out on a full row or a big word. Payout rule is TBD.
5. **Steal:** take an opponent's word, add 1+ rack letters, and anagram it into a longer valid word. The word moves to your row.
6. **Players:** 1 human vs 1 bot for the POC.
7. **Tile set:** Hebrew Scrabble-style distribution and point values. I'll write one down in v0.1.

## Stack bootstrap (once)

- [ ] `npm create vite@latest . -- --template react-ts`, then add Tailwind, Zustand, `@dnd-kit/core`, `use-sound`, Vitest
- [ ] `tsconfig` strict, `<html lang="he" dir="rtl">`
- [ ] Folders per CLAUDE.md: `engine/ bot/ dictionary/ store/ audio/ components/ data/`
- [ ] `git init`

---

## v0.1 — "Words on a Page" (POC core, ~1 session)

Prove the loop: rack → row → validate → score. Single player, no bot, no DnD.

- [ ] **Dictionary (real data, minimal):** get a real Hebrew word list (Hspell, or an open Hebrew list) and write `scripts/build_dictionary.py` as specced. Skip frequency at first: emit everything as tier 1, with the `freq` field ready for v0.4.
- [ ] `dictionary/` loader: `Set<string>` plus `isValid(word)`
- [ ] `engine/letters.ts`: final-letter normalization (ך ם ן ף ץ ↔ כ מ נ פ צ) so tiles are stored in base form and rendered final at word end
- [ ] `engine/tiles.ts`: tile distribution, point values, shuffled bag, draw
- [ ] `engine/types.ts`: strict types for `Tile`, `Cell`, `Row`, `Board`, `Move`, `GameState`
- [ ] `engine/score.ts`: letter points plus a basic length bonus
- [ ] `store/`: Zustand with rack, rows, bag, score, `placeTile`, `submitRow`
- [ ] **UI:** RTL page with a 7-tile rack, one row, and a submit button. Click a tile to place it, click a placed tile to return it. Show valid/invalid.
- [ ] Vitest tests for letters, score and validation

**Done when:** I can form a real Hebrew word, get scored, and refill the rack.

## v0.2 — "The Board" (rows, bonus, pot)

- [ ] Multi-row board (5 rows) with bonus cells in `engine/board.ts`
- [ ] Bonus scoring: letter and word multipliers, row-complete bonus
- [ ] Pot (קופה) accumulation and payout, as a pure engine function
- [ ] Turn lifecycle in the store: play, score, draw, end turn, game end
- [ ] Row UI with bonus cell styling and a pot display in the HUD
- [ ] Engine tests for bonus and pot

**Done when:** a full solo game plays to the end with bonus and pot working.

## v0.3 — "The Opponent" (naive bot and steal)

- [ ] `engine/steal.ts`: given an existing word plus rack letters, find valid anagrams that use all the original letters plus at least one new one. Index the dictionary by sorted-letter key.
- [ ] Steal UI: select an opponent row, pick rack letters, preview, confirm
- [ ] `bot/`: simple solver (best word from rack, take the first valid steal) with a fixed `thinkingDelayMs`. No difficulty yet.
- [ ] Two-player turn alternation in the store
- [ ] Steal tests, including final-letter cases

**Done when:** a human and the bot play a full game and steals work both ways. **This is the real POC.**

## v0.4 — "Fair Bot" (tiers and difficulty)

- [ ] Frequency data: Hebrew Wikipedia dump or an existing frequency list, with log10 tiering in `build_dictionary.py`. Print sample words per tier for threshold tuning.
- [ ] Dictionary JSON gets `{tier, freq}` and the loader exposes `tierOf(word)`
- [ ] `BotDifficultyConfig`: `maxDictionaryTier`, `topCandidatePoolSize`, `stealDetectionChance`, `maxAnagramComplexity`, `thinkingDelayMs`
- [ ] Weighted-random candidate selection instead of argmax
- [ ] Easy / Medium / Hard presets plus a selector
- [ ] Bot tests: Easy never plays Tier 3, and the steal rate stays within bounds

## v0.5 — "Retro Joy" (look, feel, sound)

- [ ] Tailwind design tokens: cream/amber tiles, bevels, EGA/VGA palette, DOS-style chrome
- [ ] Logo: two tiles reading אותי אותי with point badges
- [ ] `@dnd-kit/core` drag and drop, with click and keyboard still working
- [ ] Animations: tile bounce, bonus glow, score pop into the pot, steal animation
- [ ] `audio/` with `use-sound`: clack, snap, buzzer, bonus chime, steal fanfare, plus a mute toggle in the top bar
- [ ] Sound assets (needs licensing or generation, see open questions)

## v0.6 — "Polish and Ship"

- [ ] Game setup screen, rules and help modal, restart
- [ ] Save and resume in localStorage
- [ ] Keyboard accessibility and focus order in RTL
- [ ] Performance check for dictionary load and steal search
- [ ] Production build and deploy (Vercel)

---

## Risks

| Risk | Mitigation |
|---|---|
| Hspell is GPL, so licensing and distribution of the derived JSON | Decide up front. The word list ships in the bundle. |
| Dictionary size (hundreds of thousands of inflected forms) hurts load time | Gzip static JSON in v0.1, measure. Fall back to a trie or a compact packed format if needed. |
| Steal search over the full dictionary is slow | Sorted-letter anagram index built at load, precomputed per length. |
| Rules ambiguity ("Bonus" originals) | Lock the assumptions above before v0.2. |
| No frequency corpus on hand | v0.1–0.3 run with everything as tier 1, so they are not blocked. |

## Open questions

1. Are the rule assumptions above right, especially rows per player, the steal rule and the pot payout?
2. Do you have an Hspell copy and a frequency list, or should I source them?
3. Sound: generate simple synthesized SFX (fast, no licensing) or use sound packs?
4. Should I start with the v0.1 bootstrap now?
