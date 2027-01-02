# Piston shop

A multi-store demo shop built with [Piston](https://github.com/pistonjs/piston), a Rails-style framework for Cloudflare Workers. The demo takes no payments and ships no goods.

## What it shows

- **One Durable Object per store** (`/stores/:slug`, `/admin/:store`): each store is a registered `Store` Durable Object with its own SQLite database holding `StoreProfile`, `Category`, `Product`, `Cart`, `CartItem`, `Order` and `OrderItem`. Storefront and admin routes run inside the store object through `r.inside`.
- **Two themed stores on one platform** (`/`): **Quarrel** (ceramic floor and wall tiles, priced in EUR) and **Selvedge** (printed cotton by the metre, priced in GBP). Each store sets its own accent colour with WCAG AA button and link contrast.
- **D1 home page index**: D1 holds accounts, sessions, memberships, invitations, the object registry and `StoreListing` summaries. The home page reads only D1. The admin queues `PublishListingJob` after a product or store settings change. Category changes leave the summary alone. The job runs inside the store and updates its D1 summary. Stock changes from checkout and cancellation leave the summary alone because it shows active product counts and patterns.
- **Server-rendered inline SVG patterns**: nine seamless geometric motifs (`quarrel`, `checker`, `herringbone`, `stripe`, `scallop`, `lattice`, `terrazzo`, `quarter_arc`, `star_cross`) rendered from validated product settings with no photographs.
- **Per-store cookie carts**: unguessable cart tokens stored in `HttpOnly`, `SameSite=Lax` cookies keyed by the store's object ID, isolated between visitors and between stores, and preserved if the store changes its URL slug.
- **Atomic object checkout**: `CheckoutForm` (`ApplicationForm`) validation, copied order line items, an unguessable order page (`/stores/:slug/orders/:token`) and one order per cart. `Order.place` creates the order and lowers stock in one SQLite transaction. A repeated submission with the same cart returns its existing order. If the total or currency changes before the visitor orders, checkout shows the new total and asks again.
- **Store accounts** (`/account`): sign up to create up to three stores and manage the stores you own or work on. Owners manage store settings and members. Staff manage products, categories and orders. Shoppers can browse and check out without an account.
- **Staff invitations** (`/admin/:store/members`): an owner creates a link and sends it to the invited person. The link opens `/invitations/:token`, which shows the store, role and invited email. The visitor can sign in or sign up and return to the same page to accept. The invitation expires after seven days and can be accepted once. Until the shop verifies email addresses, treat the link like a password. Owners can cancel open invitations and remove staff.
- **Store admin** (`/admin/:store`): each request checks membership by the store's object ID. `StorePolicy` decides what only the owner may do. Renaming the store's address keeps its members and carts. A new storefront works right away and appears on the home page after its first active product.
- **Workers-runtime tests**: Vitest tests with `runInObject`, job helpers and factories running inside workerd against local D1 and Durable Object migrations.

Store creation reserves the requested address, adds the owner and sets up the storefront. If setup fails, the shop removes the store and frees the address. If the Worker stops before writing the profile, the unfinished address may stay reserved. An unfinished store uses one of the three places and stays off the account page.

## Running locally

```sh
pnpm install --frozen-lockfile
printf 'SECRET_KEY=%s\n' "$(openssl rand -hex 32)" > .dev.vars
pnpm db:reset
pnpm dev
```

Create `.dev.vars` once per checkout and keep it private. Locally, `pnpm db:seed` runs `SampleStoresJob` directly to create any missing sample stores, creates `owner@example.com` (the owner of both stores) and `staff@example.com` (a staff member of Quarrel), adds their memberships, and prints a random password for each new account. Existing accounts, passwords and store data stay unchanged.

Open `/` for the list of stores, `/stores/quarrel` or `/stores/selvedge` for a storefront, and `/admin/quarrel` or `/admin/selvedge` to sign in and manage a sample store. Open `/account` to see all your stores.

Run the project checks with these commands.

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Deploying

Sign-in needs the Workers Paid plan when deployed. Hashing a password takes about 130 ms of CPU time.

For the first deploy, create a private secret file for `SECRET_KEY` (`.env.production` is gitignored):

```sh
printf 'SECRET_KEY=%s\n' "$(openssl rand -hex 32)" > .env.production
pnpm exec piston deploy --secrets-file .env.production
```

Later deploys need only `pnpm exec piston deploy`. A new `SECRET_KEY` signs everyone out and breaks open invitation links.

On the first deploy, Piston asks before creating one D1 database (`piston-shop-db`) and two queues (`piston-shop-jobs` and `piston-shop-jobs-failed`). It then applies the D1 migrations and publishes the Worker.

Because `piston db seed production` reads D1 and cannot call Durable Objects, `config/schedule.ts` runs `SampleStoresJob` every hour to create missing sample stores and daily at 04:00 UTC to reset both sample stores. The reset deletes their carts and orders, so an order page from the day before answers with a 404. The address of a sample store cannot change, because the job finds the store by it. Wait for the hourly job to create Quarrel and Selvedge, then run:

```sh
pnpm exec piston db seed production
```

The command asks for confirmation first. Outside a terminal, add `--yes`. It reads the sample store IDs from D1, creates `owner@example.com`, `staff@example.com` and their memberships, and prints the random password for each new account. If the sample stores do not exist yet, it stops and tells you to wait for the hourly job.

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
