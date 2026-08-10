<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# DevBiz — project notes

Business management app for a solo software developer. Next.js App Router +
Prisma/SQLite. See README.md for the full tour.

## Conventions

- **Never store derived money values.** Everything (invoice balances, project
  profit, margins, effective rates, client lifetime value) is computed in
  `src/lib/calc.ts` from the source rows on each read.
- **Pages are a pair**: `page.tsx` is a server component that loads data, and a
  sibling `*-view.tsx` client component renders, filters and sorts it. Dates
  cross that boundary as real `Date` objects.
- **Forms are generated.** `src/lib/entities.ts` defines the fields for each
  model; the shared modal in `src/components/entity-form.tsx` renders them and
  saves through the generic `saveEntity` server action. To add a field: update
  the Prisma model, then add it to the entity spec. Mark rarely used fields
  `advanced: true` so the common path stays short.
- **Mutations are server actions** in `src/lib/actions.ts`, which revalidate the
  layout; client components call `router.refresh()` afterwards.
- **All colour comes from CSS custom properties** defined in
  `src/app/globals.css` (`--text`, `--surface`, `--green`, …) so light and dark
  themes stay in step. Don't hardcode hex values in components.
- **User scoping**: never read a user id directly — call `getCurrentUser()` /
  `getUserId()` from `src/lib/db.ts`. That is the single seam for multi-user.

## Commands

```bash
npm run dev        # dev server
npm run build      # prisma generate + next build
npm run db:reset   # drop, recreate and re-seed the demo database
npx tsc --noEmit   # type check
```
