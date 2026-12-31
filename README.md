# Piston shop

A multi-store demo shop built with [Piston](https://github.com/pistonjs/piston), a Rails-style framework for Cloudflare Workers. This is a demo: no payment is taken and nothing ships.

## What it shows

- **Two themed stores on one platform** (`/`, `/stores/:slug`): **Quarrel** (ceramic floor and wall tiles, priced in EUR) and **Selvedge** (printed cotton by the metre, priced in GBP). Each store sets its own accent colour with WCAG AA button and link contrast.
- **Server-rendered inline SVG patterns**: nine seamless geometric motifs (`quarrel`, `checker`, `herringbone`, `stripe`, `scallop`, `lattice`, `terrazzo`, `quarter_arc`, `star_cross`) rendered from validated product settings with no photographs.
- **Per-store cookie carts**: unguessable cart tokens stored in `HttpOnly`, `SameSite=Lax` cookies, isolated between visitors and between stores.
- **Atomic D1 checkout**: `CheckoutForm` (`ApplicationForm`) validation, copied order line items, an unguessable order page (`/stores/:slug/orders/:token`) and one order per cart. The same D1 batch creates the order and lowers the stock. If the total or currency changes before the visitor orders, checkout shows the new total and asks again.
- **Local-only admin** (`/admin/:store`): order management (cancelling returns stock in one D1 batch), product creation, editing, pattern preview and archiving, categories, and store settings. Piston has no sign-in yet. The admin opens automatically in `piston dev` and defaults to `404` in builds and tests. The `ADMIN_OPEN` Worker binding can override that default.
- **Workers-runtime tests**: Vitest tests with factories running inside workerd against local D1 migrations.

## Running locally

```sh
pnpm install --frozen-lockfile
pnpm db:reset
pnpm dev
```

Open `/` for the list of stores, `/stores/quarrel` or `/stores/selvedge` for a storefront, and `/admin/quarrel` or `/admin/selvedge` for the local admin.

To verify everything:

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Renewing the packages in `.piston-local/`

Piston is not published to npm yet, so `@pistonjs/core`, `@pistonjs/database` and `@pistonjs/cli` are installed from local tarballs in `.piston-local/`.

From a sibling checkout of Piston (for example `../piston`):

```sh
cd ../piston
pnpm build:packages
for pkg in core database cli; do
  pnpm --dir "packages/$pkg" pack --out "$OLDPWD/.piston-local/pistonjs-$pkg-0.0.0.tgz"
done
cd -
pnpm install
```

Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` after updating the tarballs.
