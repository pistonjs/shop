# Piston shop

A shop platform built with [Piston](https://github.com/pistonjs/piston), a Rails-style framework for Cloudflare Workers. Each store has a storefront and an admin. It is a demo: nobody can pay, and nothing ships.

Piston is not on npm yet, so its packages are in `.piston-local/`.

```sh
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm dev
```
