# ExpiryGuard

Track what is in your kitchen and use it before it expires. Built with Next.js, with a Postgres database and email and password accounts.

## Features

- Sign up, sign in, sign out and change password. Each account sees only its own products.
- Add, edit, search, filter and delete products.
- Scan a barcode with the camera, or type it. Details are filled in from [Open Food Facts](https://world.openfoodfacts.org).
- A dashboard of expired, expiring and safe products.
- One expiry notification a day while the app is open.
- Products saved in the browser by the earlier version can be moved into an account from the dashboard.

## Run it locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and create an account. There is nothing to configure: without `DATABASE_URL`, data is kept in an embedded Postgres in `.data/`. Delete that folder to start fresh.

The camera works on `localhost` and on HTTPS sites only.

## Deploy on Vercel

The deployed app needs a Postgres database.

1. In the Vercel project, open **Storage** and create a **Neon** Postgres database.
2. Connect it to the project for Production and Preview. This sets `DATABASE_URL`.
3. Redeploy. The tables are created on the first request.

## Environment variables

| Name | Needed | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | On Vercel | Postgres connection string (`POSTGRES_URL` also works) |
| `OPEN_FOOD_FACTS_URL` | No | Another address for the barcode lookup |

## Tests

Start the app, then run the API tests in a second terminal. They create test accounts, so use a local database.

```bash
npm test
```
