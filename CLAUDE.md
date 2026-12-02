# dygma-drills

Raise Drills: a Next.js app that trains typing, navigation and shortcuts against the user's own Bazecor export. Everything runs in the browser; layouts and progress stay in local storage.

## Commands

```bash
pnpm install         # pnpm only, no package-lock.json
pnpm dev             # http://127.0.0.1:3000
pnpm typecheck
pnpm test            # node --test tests/*.test.mjs
pnpm test:e2e        # Playwright, uses local Chrome
pnpm build
pnpm build:legacy    # original single-file trainer -> dist/index.html
```

## Layout of the repo

- `src/app`: App Router pages, policy pages, `api/capabilities` route.
- `src/components`: React shell, layout onboarding, trainer wrapper.
- `src/core/{domain,application,ports}`, `src/adapters`: framework-free validation and use cases behind ports, browser storage and static catalog adapters.
- `src/trainer/engine.js`: the trainer itself, mounted by `Trainer.tsx` and cleaned up on unmount.
- `src/index.html`, `src/corpus.js`, `scripts/build.mjs`: the original standalone trainer, kept for regression comparison.
- `layouts/raise2-stock.json`: the stock demo export.
- `reference/bazecor/`: data mined from Bazecor 1.10.0 (GPL-3.0-only): key geometry, cap shapes, country legends.
- `docs/bazecor-notes.md`: keycode encoding, superkey and macro formats, per-model matrix facts. Read it before touching key decoding, thumb slots or legends.
- `docs/hardware-checklist.md`: manual checks on a real Raise 2.

## Design rules

- Scoring is on outcome, never on the physical key: the browser only sees what the firmware emits, so macros, superkeys and layer holds all count through what came out.
- Nothing about a specific layout is hard-coded except the bundled demo.
- The Raise 2 board is drawn from geometry measured off Dygma's printable PDF (`RAISE_GEOM_*`, key units). Other models use Bazecor's drawing (`BAZECOR_GEOM`) scaled from its 77.5 px unit.
- Which matrix slot sits under which thumb cap is fixed by the board's wiring per Raise generation (`RAISE_SLOTS` / `RAISE_LOWER_SLOT`) and matches Bazecor's drawing. Don't add a calibration step for it.
- Browser storage keys: `raise.stats.v1` (leitner boxes), `raise.history.v1` (weekly practice history), `raise.prefs.v1` (languages, legend, learned glyphs, shape override), `raise.layout.v1` (last loaded export), plus `raise.*` UI preferences.
- Never commit a personal Bazecor export: macros can contain private text.

## Conventions

- Conventional commit titles, one logical change each.
- Comments only where the code cannot say it (a non-obvious constraint or a fact learned from hardware).

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
