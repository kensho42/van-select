# AGENTS.md

## Purpose

This file is for agent-oriented guidance. Keep `README.md` developer-centric and use this file for workflow, constraints, and repo-specific implementation rules.

## Repo Layout

- `packages/van-select`: library source, tests, and build config
- `apps/demo`: demo app and visual validation surface

## Commands

- `bun install`
- `bun run dev`
- `bun run lint`
- `bun run typecheck`
- `bun run test`
- `bun run build`
- `bun run check`

## Working Rules

- Use Bun, not pnpm.
- Treat `van-select` as the public library package name.
- Keep the public API VanJS-native and controlled by `van.state`.
- Prefer targeted edits over broad refactors.
- Keep demo changes in `apps/demo` and library changes in `packages/van-select`.
- If the public API changes, update the relevant docs anywhere in the repo before finishing.
- If new API surface is added, add or update examples so the docs show real usage, not just a symbol list.

## Verification

- Run `bun run check` before claiming completion on cross-cutting changes.
- If you only changed the demo, `bun run lint`, `bun run typecheck`, and `bun run build` are usually sufficient.
- If you changed library behavior, run the relevant `van-select` tests before broader checks.
