# ExpiryGuard

Know what is in your kitchen and use it before it expires.

Scan a product, photograph its expiry date, and the app shows you what to use first. It works in the browser on a phone or a laptop.

**[Open the app](https://expiry-tracker2.vercel.app)** · [User guide](docs/user-guide.md) · [How it works](docs/how-it-works.md)

[![Watch the one-minute walkthrough](docs/images/walkthrough.jpg)](docs/walkthrough.mp4)

*Click the picture to watch the one-minute walkthrough. It has no sound.*

## What it does

| See what to use first | Scan the barcode | Read the date from a photo |
| --- | --- | --- |
| ![Dashboard with expired, soon and safe counts](docs/images/dashboard.png) | ![Scan page with a barcode in the frame](docs/images/scan.png) | ![Form with the expiry date filled in from a photo](docs/images/date-read.png) |

| Fill the details from the pack | Find any product | Choose your reminders |
| --- | --- | --- |
| ![Form with name and brand filled in from a photo](docs/images/pack-photo.png) | ![Product list with search and categories](docs/images/products.png) | ![Settings page with notifications switched on](docs/images/settings.png) |

- **Accounts.** Each account sees only its own products, on any device.
- **Barcode scanning.** Details come from [Open Food Facts](https://world.openfoodfacts.org). If a product is missing there, you fill it in once and your next scan remembers it.
- **Pack photos.** The app reads the name, brand and expiry date on your device. AI is an optional backup for photos the device cannot read.
- **Medicine codes.** The square code on some medicine packs holds the expiry date, and the app reads it.
- **Reminders.** One notification a day about products that expire soon, while the app is open.

Always check what the app read against the pack before you save.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/aaditya755/expiry-tracker.git
cd expiry-tracker
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and create an account. There is nothing to configure. Without `DATABASE_URL`, data is kept in an embedded Postgres in `.data/`. Delete that folder to start fresh.

Browsers allow the live camera on `localhost` and on HTTPS sites only.

## Put it online with Vercel

1. Import the repository as a Vercel project.
2. Open **Storage**, create a **Neon** Postgres database and connect it for Production and Preview. This sets `DATABASE_URL`.
3. Redeploy. The tables are created on the first request.

## Environment variables

| Name | Needed | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | On Vercel | Postgres connection string. `POSTGRES_URL` also works |
| `ADAPTION_API_KEY` | No | Lets [Adaption](https://docs.adaptionlabs.ai) read the photos that the device cannot. Only those photos are sent to it |
| `ADAPTION_MODEL` | No | Another model that accepts images. The default is `gemma-4-31b-it` |
| `ADAPTION_BASE_URL` | No | Another address for that service |
| `OPEN_FOOD_FACTS_URL` | No | Another address for the barcode lookup |

Keep keys in Vercel or in `.env.local`. Never commit them.

## Tests

Start the app, then run the tests in a second terminal. They create test accounts, so use a local database.

```bash
npm test
npm run lint
```

## Built with

Next.js 16, React 19, TypeScript, Tailwind CSS 4 and Postgres. Barcodes are read by [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) and printed text by [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) models that run in the browser.

## Credits

The barcode details and the product photos in the screenshots and the video come from [Open Food Facts](https://world.openfoodfacts.org) contributors. The data is under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/) and the photos are under [CC BY-SA](https://creativecommons.org/licenses/by-sa/3.0/). The account and the other products shown are samples.
