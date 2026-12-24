# ExpiryGuard

Track what is in your kitchen and use it before it expires. Built with Next.js, with a Postgres database and email and password accounts.

## Features

- Sign up, sign in, sign out and change password. Each account sees only its own products.
- Add, edit, search, filter and delete products.
- Scan a barcode with the camera, or type it. Details are filled in from [Open Food Facts](https://world.openfoodfacts.org).
- Read the expiry date from a photo of the pack. This runs on the phone.
- Read the square codes on medicine packs that hold the expiry date.
- Fill in name, brand and category from a photo of the pack. This also runs on the phone. If the phone cannot read a pack and `ADAPTION_API_KEY` is set, AI reads the photo instead.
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
| `ADAPTION_API_KEY` | No | Lets [Adaption](https://docs.adaptionlabs.ai) read the photos that the phone cannot. Only those photos are sent to that service |
| `ADAPTION_MODEL` | No | Another model that accepts images. The default is `gemma-4-31b-it` |
| `OPEN_FOOD_FACTS_URL` | No | Another address for the barcode lookup |

## Tests

Start the app, then run the tests in a second terminal. They create test accounts, so use a local database.

```bash
npm test
```
