# Piston shop

A multi-store demo shop built with [Piston](https://github.com/pistonjs/piston), a Rails-style framework for Cloudflare Workers. The demo takes no payments and ships no goods.

## What it shows

- **One Durable Object per store** (`/stores/:slug`, `/admin/:store`): each store is a registered `Store` Durable Object with its own SQLite database holding `StoreProfile`, `Category`, `Product`, `Cart`, `CartItem`, `Order` and `OrderItem`. Storefront and admin routes run inside the store object through `r.inside`.
- **Two themed stores on one platform** (`/`): **Quarrel** (ceramic floor and wall tiles, priced in EUR) and **Selvedge** (printed cotton by the metre, priced in GBP). Each store sets its own accent colour with WCAG AA button and link contrast.
- **D1 home page index**: D1 holds the object registry and `StoreListing` summaries. The home page reads only D1. The admin queues `PublishListingJob` after a product or store settings change. Category changes leave the summary alone. The job runs inside the store and updates its D1 summary. Stock changes from checkout and cancellation leave the summary alone because it shows active product counts and patterns.
- **Server-rendered inline SVG patterns**: nine seamless geometric motifs (`quarrel`, `checker`, `herringbone`, `stripe`, `scallop`, `lattice`, `terrazzo`, `quarter_arc`, `star_cross`) rendered from validated product settings with no photographs.
- **Per-store cookie carts**: unguessable cart tokens stored in `HttpOnly`, `SameSite=Lax` cookies keyed by the store's object ID, isolated between visitors and between stores, and preserved if the store changes its URL slug.
- **Atomic object checkout**: `CheckoutForm` (`ApplicationForm`) validation, copied order line items, an unguessable order page (`/stores/:slug/orders/:token`) and one order per cart. `Order.place` creates the order and lowers stock in one SQLite transaction. A repeated submission with the same cart returns its existing order. If the total or currency changes before the visitor orders, checkout shows the new total and asks again.
- **Local-only admin** (`/admin/:store`): order management (cancelling returns stock in one transaction inside the store object), product creation, editing, pattern preview and archiving, categories, and store settings (including renaming the store's URL slug in the registry). Piston has no sign-in yet. The admin opens automatically in `piston dev` and defaults to `404` in builds and tests. The `ADMIN_OPEN` Worker binding can override that default.
- **Workers-runtime tests**: Vitest tests with `runInObject`, job helpers and factories running inside workerd against local D1 and Durable Object migrations.

## Running locally

```sh
pnpm install --frozen-lockfile
pnpm db:reset
pnpm dev
```

The seed script calls each store's `seed` instance method to import its sample catalog and historical orders and publish its listing. Running the script again fills in missing stores or listings and leaves complete stores as they are. The seeds run only locally because `piston db seed <environment>` cannot call Durable Objects.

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

Piston is not published to npm yet, so `@pistonjs/core`, `@pistonjs/database`, `@pistonjs/jobs`, `@pistonjs/objects` and `@pistonjs/cli` are installed from local tarballs in `.piston-local/`.

From a sibling checkout of Piston (for example `../piston`):

```sh
cd ../piston
pnpm build:packages
for pkg in core database jobs objects cli; do
  pnpm --dir "packages/$pkg" pack --out "$OLDPWD/.piston-local/pistonjs-$pkg-0.0.0.tgz"
done
cd -
pnpm install
```

Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` after updating the tarballs.
