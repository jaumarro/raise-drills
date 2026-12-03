# Raise Drills

A keyboard-first learning studio for Dygma Raise 2 (ISO and ANSI). Import a Bazecor JSON backup, explore your layers, and practice Keys, Code, Navigate, and Chords. Exports and progress stay in browser storage. Dark, light, and system themes are supported.

Try it at **[raise-drills.jaumenicolau.dev](https://raise-drills.jaumenicolau.dev)**. No account or install needed.

Raise Drills is an independent project. It is not affiliated with, endorsed by, or supported by Dygma. Dygma, Raise, Defy, and Bazecor are trademarks of their respective owners.

## Run locally

Requires Node.js 20.9 or newer (Node 24 LTS recommended).

```bash
pnpm install
pnpm dev
```

Open http://127.0.0.1:3000. Choose a drill to import your own export or explicitly try the stock demo. The demo is session-only. The app never flashes firmware or writes to the keyboard.

```bash
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
pnpm start
```

Browser tests use locally installed Google Chrome. To use Playwright's bundled Chromium instead, install it with `npx playwright install chromium` and remove `channel: 'chrome'` from `playwright.config.ts`.

## Architecture

- `src/app`: Next.js App Router pages, metadata, and HTTP route handlers.
- `src/components`: React application shell, themes, layout onboarding, and trainer lifecycle wrapper.
- `src/core/domain`: framework-independent export validation and training catalog types.
- `src/core/application`: use cases; dependencies are supplied through ports.
- `src/core/ports`: external capability interfaces.
- `src/adapters`: browser storage and static training catalog implementations.
- `src/trainer`: the established trainer extracted behind a scoped lifecycle adapter. React owns navigation and the shell; this adapter owns its subtree and cleans up events/timers on unmount.

`GET /api/capabilities` exercises the API boundary → application use case → catalog port → static adapter. The browser imports exports locally; there is no layout-upload endpoint. Add a database adapter and corresponding use case when cloud storage becomes a real feature. No database, account, or secrets are needed now.

The SPA experience uses Next.js client navigation; pages also have directly addressable URLs. This is a normal Next.js deployment, not a static export, so future API endpoints can run in the same project.

## Vercel

1. Push the repository to your Git provider.
2. Import the repository in Vercel and keep the Next.js framework preset.
3. Use the repository root, `npm run build`, and the framework's default output settings.
4. No environment variables or external storage are needed.

Vercel Hobby is for personal/non-commercial use. Check the current [plan terms](https://vercel.com/legal/terms) before monetizing the project. This implementation does not deploy automatically.

For other Node providers, use `pnpm install --frozen-lockfile`, `pnpm build`, then `pnpm start --hostname 0.0.0.0` with the provider's port configuration. `next.config.ts` also enables standalone output. A standalone deployment must include `public/` and `.next/static/` alongside `.next/standalone/server.js`, as described in the [Next.js standalone documentation](https://nextjs.org/docs/app/api-reference/config/next-config-js/output).

## Storage and privacy

The app retains existing keys `raise.layout.v1`, `raise.prefs.v1`, and `raise.stats.v1`, plus `raise.history.v1` for daily practice history. Metadata and UI preferences use additional `raise.*` keys. My layout exposes separate layout deletion and progress reset. Clearing all site data also clears theme and shortcut choices.

Imports are validated before replacing the current layout. If storage is unavailable, a valid import can be used for the current session with an explicit notice. Bazecor exports may contain sensitive macro text; the app does not upload them, but local browser profiles are not an encrypted vault.

Fonts are served locally. No analytics, account system, advertising, or tracking cookies are included. A hosting provider can still process normal HTTP request logs.

## Hardware and browser limitations

- Raise 2 only; Defy support is deferred until hardware validation is available.
- Browser events reveal firmware output, not the identity of the physical switch.
- Pure layer holds, duplicate outputs, certain media keys, and browser/OS-reserved shortcuts cannot always be distinguished or received.
- The current chord library primarily describes macOS WebStorm/readline/tmux conventions.
- Tab remains available for navigating the app; the trainer excludes reserved navigation keys from random Keys prompts.

Use [the hardware checklist](docs/hardware-checklist.md) for real Raise 2 validation.

## Provenance and launch preparation

The bundled export is the original stock demo; no personal export is included. Bazecor-derived reference data retains GPL-3.0-only provenance; see [source notes](docs/bazecor-notes.md), `public/licenses/`, and the Credits page.

## License

Raise Drills is licensed under the GNU General Public License v3.0 only. See [LICENSE](LICENSE). Bundled fonts, icons and libraries keep their own licenses, listed in `public/licenses/`.

Policy pages describe implemented behavior. Before a public launch, confirm operator/contact details and hosting disclosures applicable to the service and jurisdiction. The existing LinkedIn attribution is not a substitute for any additional legally required operator details.

## Original standalone trainer

The original `src/index.html`, corpus, and build script remain available for regression comparison:

```bash
npm run build:legacy
npm run serve:legacy
```

This produces `dist/index.html` and serves it on port 8765. It is separate from the new Next.js app.
