import argparse
import json
import math
import re
from pathlib import Path

HEBREW_LETTERS_RE = re.compile(r"^[א-ת]+$")


def load_hspell_words(path: Path, min_len: int, max_len: int) -> set[str]:
    words: set[str] = set()
    for line in path.read_text(encoding="utf-8").splitlines():
        token = line.strip().split()[0] if line.strip() else ""
        if min_len <= len(token) <= max_len and HEBREW_LETTERS_RE.match(token):
            words.add(token)
    return words


def load_frequencies(path: Path | None) -> dict[str, int]:
    if path is None:
        return {}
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
    parser.add_argument(
        "--freqs",
        type=Path,
        default=None,
        help="Path to JSON mapping word -> frequency count. Without it every word is Tier 1 (v0.1-v0.3).",
    )
    parser.add_argument("--out", type=Path, default=Path("src/data/dictionary.json"), help="Output JSON path")
    parser.add_argument("--min-len", type=int, default=2, help="Shortest word to keep")
    parser.add_argument("--max-len", type=int, default=15, help="Longest word to keep (the game rows hold 8)")
    parser.add_argument("--tier1-min-log", type=float, default=2.5, help="Min log10(count+1) for Tier 1")
    parser.add_argument("--tier2-min-log", type=float, default=1.0, help="Min log10(count+1) for Tier 2")
    args = parser.parse_args()

    hspell_words = load_hspell_words(args.hspell, args.min_len, args.max_len)
    freqs = load_frequencies(args.freqs)

    # Compact output: tier -> sorted word list. Frequencies only matter for tiering, so they are not shipped.
    tiers: dict[str, list[str]] = {"1": [], "2": [], "3": []}
    for word in sorted(hspell_words):
        count = freqs.get(word, 0)
        tier = assign_tier(count, args.tier1_min_log, args.tier2_min_log) if freqs else 1
        tiers[str(tier)].append(word)

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(tiers, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    counts = {tier: len(words) for tier, words in tiers.items()}
    print(f"Wrote {len(hspell_words)} words to {args.out} (tiers: {counts})")


if __name__ == "__main__":
    main()
