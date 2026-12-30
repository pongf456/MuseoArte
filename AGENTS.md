<!-- BEGIN:repo-guidance -->

## Repo-specific guidance (MuseoArte)

- Academic museum system (Spanish-language domain/docs). Current code is the bare create-next-app scaffold; `documentación/` (especially `Stack tecnológico.md`, `Diseño de la DB.md`, `Modelado del sistema.md`) describes the **target** design, not implemented code. Read it before modeling features.
- Package manager is **pnpm** (`pnpm@12.4.1`). Use `pnpm`, not npm/yarn. `pnpm-workspace.yaml` sets `allowBuilds` with `argon2: false` and `sharp: false`; don't assume native postinstall builds run.
- Commands: `pnpm dev`, `pnpm build`, `pnpm lint` (ESLint only), `pnpm test` (Vitest, jsdom, watch mode — use `pnpm test --run` for CI-style runs; single file/name: `pnpm vitest run <file> -t "<text>"`). There is no typecheck script: `pnpm exec tsc --noEmit`. No CI workflows exist.
- TypeScript path alias `@/*` maps to the **repo root** (`./*`), not `src/`. App Router lives in `app/`, shadcn/ui in `components/ui/`, helpers in `lib/`.
- UI stack is **Base UI** (`@base-ui/react`), not Radix, via shadcn `base-nova` style (`components.json`). `lib/utils.ts` re-exports `cn` from the `cn` package. Tailwind v4 has no config file; CSS is loaded through `@tailwindcss/turbopack` in `next.config.ts` (`turbopack.rules`).
- Database: PostgreSQL schema/seed are raw SQL in `database/schema.sql` and `database/seed.sql` (apply with `psql -U <user> -d museoarte -f ...`). Drizzle ORM/drizzle-kit are installed, but no Drizzle schema/config or repositories exist yet.
- Installed key libs (some not yet used): `drizzle-orm` 1.0.0-rc.6, `jose` + `argon2` (JWT auth), `react-hook-form` + `zod`, `lucide-react`. Targeted stack also includes `date-fns`, `sonner`, `qrcode`, `@zxing/browser`, Docker Compose/Cloudflare Tunnel — not yet in `package.json`.
- Auth design: JWT in httpOnly cookie, passwords hashed with argon2, roles `operator|curator|inventory_manager|guide`; public portal under `/`, backoffice under `/admin` with login at `/admin/login`. Ticket serials are HMAC-SHA256 signed with `TICKET_SIGNING_SECRET` (see `Stack tecnológico.md`).
- No tests or Vitest setup file exist yet; tests are expected under Vitest with jsdom and `@testing-library/react`.
- Keep the `BEGIN:nextjs-*` blocks below: `next dev` regenerates them and expects `AGENTS.md` to be committed with changes.

<!-- END:repo-guidance -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
