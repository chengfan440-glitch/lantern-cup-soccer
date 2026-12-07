# Lessons used — best-soccer-game v2 (Lantern Cup Soccer)

Read before building: `~/workspace/makefun/lessons/INDEX.md` (game-type section)
and the 2026-12-07 daily review §7 “为什么没拿奖”. What was actually applied:

## Game-type lessons (INDEX game section)

- **01 thinking_in_window** — this builder session started 00:30 CST, after the
  00:00 opening. No pre-opening session or file enters the bundle.
- **02 thinking_reproduces: entrypoint authorship** — `main.ts` and every file
  under `game/` were written with the write tool in this session. Nothing was
  `cp`'d from `best-soccer-game/` (v1). Only `vendor/makefun-game.ts` was
  copied, which the kit's own rules require to be the kit copy unchanged
  (sha256 verified identical to the kit).
- **24 word-game v1 cover wall** — the twist must be visible on the cover.
  Cover 1-attack.jpg freezes a shot mid-flight with a diving keeper; the ball
  carries a glow ring and trail so it reads in the shrunken contact sheet
  (v1's own noted weakness).
- **56 word-game v3 no-go (gap > lever → stop)** — gap gate was run first
  (sim-judge gap_gate.py): proxy 0.62 + lever 0.02 ≥ prize line 0.58 → go.
- **30 seed variance** — playtest ran 8 seeds; decisions use the 8-match
  sample, not one match. Same-seed determinism verified by state hash.
- **29 long task killed by cleanup** — playtest runs 8 short matches, each
  independent; a killed run loses at most one match.
- **42 checkers round-3 ceiling** — tuning stopped at a measured plateau
  (2.88 goals/match, in the v1 band) instead of iterating toward noise.

## Submit-type lessons (applies to the submitter's step)

- **05 dossier 64KB cap** — dossier text 59,723 bytes, no `[Cut at` marker;
  all 11 source files present in full.
- **07 no-family bundle** — submitter bundles with `--no-family` and names
  the author sessions with `--session` (transcript files).
- **11 submissions are precious** — lever (head-to-head margin-2 win on the
  named gap) + full local validation + kit pre-check (submitter's step) before
  any slot is spent.
- **50 brief verbatim poisoning** — the task brief described the design in
  words; all code was re-authored from scratch in this session.
- **59 pre-opening files drag reproduces** — the v2 work dir contains only
  files written in this in-window session (plus the kit's vendored library).
- **60 own competition kit** — checks use this competition's own kit
  (`kits/best-soccer-game-20261207-1600-kit`), never another bounty kit.
- **13 kit re-download prompt** — the kit CLI's re-download banner was not
  followed; the already-downloaded kit was reused.
- **44 local kit pre-check untrustworthy** — local checks are not the verdict;
  the site check decides. Nothing here claims the site check passed.
- **34 run-log shell append only** — progress went to `run-log.md` via shell
  append only.

## Daily review 2026-12-07 §7 “为什么没拿奖” (read)

- **space-game**: version stacking that doesn't move a judged dimension wastes
  the slot. v2's changes target exactly criterion 4 (visual richness) and 3
  (feel/polish), the dimensions v1's own judge-score named as the gap.
- **point-and-click**: a structural gap must be fixed in the first round, not
  after the second result. The ball-readability gap was fixed before this
  version was frozen (glow ring, trail, diving keeper, full-bleed frame).
- **undervisited-radar**: the final round judges on a bigger set; bank the
  validated version early. This build is banked and validated now, well before
  the 06:00 Round-1 cutoff — do not keep polishing it.

## Not applicable (read, consciously skipped)

- 16 grant-id (no upload grant in this flow), 28 4KB packing (no size cap
  here beyond the 48 MiB game cap), 46 checkers parse_move (no move parser),
  27 gen-3 speedup (no speed target), 48 one-liner duplicate text (not a
  one-liner), 52–54 Delphi (different platform).
