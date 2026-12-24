# How it works

[Back to the README](../README.md)

## Overview

```mermaid
flowchart LR
  subgraph Device["Browser on your device"]
    UI["Pages"]
    BAR["Barcode reader"]
    OCR["Text reader"]
  end
  subgraph Server["Next.js server"]
    API["API routes"]
  end
  DB[("Postgres")]
  OFF["Open Food Facts"]
  AI["Adaption AI, optional"]
  UI --> BAR
  UI --> OCR
  UI <--> API
  API <--> DB
  API --> OFF
  API -.->|"only photos the device cannot read"| AI
```

## Barcodes

`lib/barcodeScanner.ts` looks at each camera frame in several ways, such as sharpened, with shadows removed and rotated. Two readings must agree before the app accepts a barcode.

The server then looks for the details in this order:

1. Details that this user saved for the barcode before
2. Open Food Facts
3. The brand, worked out from the company number at the start of the barcode

Square codes on medicine packs are read in `lib/packCode.ts`. Those codes can hold the expiry date.

## Pack photos

Photos are read in the browser with PaddleOCR models. `npm run dev` and `npm run build` copy the model files to `public/ocr`, so they are served by this app.

| File | Job |
| --- | --- |
| `lib/textReader.ts` | Finds the text in a picture |
| `lib/packText.ts` | Finds the expiry date in that text, reading dates day first |
| `lib/packName.ts` | Works out the name, brand and category |
| `lib/packPhoto.ts` | Tries several views of the photo and compares the results |

Two views of the photo should agree on a date. If only one view finds a date, it is used only when it lies between today and five years ahead.

If the device cannot read the photo and `ADAPTION_API_KEY` is set, a smaller copy goes to `/api/pack-photo`, which asks the AI model. This is limited to 40 photos a day for each user and 300 in total. The app does not store photos.

### Test results

| Test | Result |
| --- | --- |
| 200 simulated barcode scans | 186 right, 0 wrong, 14 not read |
| 60 made-up photos of printed dates | 52 right, 0 wrong, 8 not found |
| 31 real photos of pack fronts | 14 usable names, 12 partly right, 5 missing or wrong |

These were run in a desktop browser. Dates on real packs have not been measured yet, and the AI backup has only been tested with a stand-in service.

## Accounts and security

- Passwords are stored as salted scrypt hashes.
- A sign-in lasts 30 days. The browser holds a random token in a cookie that scripts cannot read, and the database holds only its hash.
- Repeated wrong passwords are blocked for a while.
- Every API route that handles products or settings checks the session and works only on that user's data.

## Database

The tables are created on the first request, in `lib/server/db.ts`.

| Table | Holds |
| --- | --- |
| `users` | Name, email, password hash and settings |
| `sessions` | Active sign-ins |
| `products` | Each user's products and expiry dates |
| `known_barcodes` | Details each user saved for a barcode |
| `login_failures` | Recent failed sign-ins, for the limit |
| `photo_reads` | How many photos were sent to AI, for the limit |

## API

All routes use JSON. Apart from sign up, sign in and sign out, they need a signed-in user.

| Route | Methods | Purpose |
| --- | --- | --- |
| `/api/auth/signup`, `login`, `logout` | POST | Accounts |
| `/api/auth/me` | GET | The signed-in user |
| `/api/auth/password` | PUT | Change the password |
| `/api/products` | GET, POST, DELETE | List, add, delete all |
| `/api/products/[id]` | GET, PUT, DELETE | One product |
| `/api/products/import` | POST | Move in products saved by the first version |
| `/api/barcode/[code]` | GET | Look up a barcode |
| `/api/pack-photo` | GET, POST | Whether AI is set up, and read a photo with it |
| `/api/settings` | GET, PUT | Reminder settings and default location |

## Folders

| Folder | Holds |
| --- | --- |
| `app` | Pages and API routes |
| `components` | Shared parts of the pages |
| `lib` | Code for the browser |
| `lib/server` | Code that runs only on the server |
| `tests` | API tests and pack-reading tests |
| `docs` | These pages, the screenshots and the video |
