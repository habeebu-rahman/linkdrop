# Linkdrop — Google Sheets link page

A mobile-first, frontend-only Next.js page for an Instagram bio. Link data comes directly from a published Google Sheet. There is no admin panel, database, or custom backend.

## 1. Google Sheet columns

Use these exact headers in row 1:

| title | url | description | category | isvisible | badge |
|---|---|---|---|---|---|
| Watch the new video | https://youtube.com/... | The latest breakdown | Latest | TRUE | NEW |
| Free resources | https://example.com | Useful resources | Resources | FALSE | FREE |

- `title` and `url` are required.
- `isvisible` controls whether the link appears.
- Use `TRUE` to show the link.
- Use `FALSE` to hide the link.
- `description`, `category`, and `badge` are optional.
- The parser also accepts `1`, `yes`, and `y` as true; all other values are false.

## 2. Publish the sheet

In Google Sheets:
1. Choose **File → Share → Publish to web**.
2. Select the worksheet tab.
3. Choose **Comma-separated values (.csv)**.
4. Publish and copy the CSV URL.

Anyone with the published CSV URL can read the published sheet. Do not put private information in it. Edit rows directly in Google Sheets; the website only reads the data.

## 3. Connect and run

Create `.env.local` in the project root:

```env
NEXT_PUBLIC_GOOGLE_SHEET_CSV_URL=PASTE_YOUR_PUBLISHED_CSV_URL
```

Then:

```bash
npm install
npm run dev
```

Open http://localhost:3000 (or the port shown by Next.js).

If no sheet URL is configured, sample links appear for preview.

## 4. Behaviour

- Only rows with `isvisible` set to `TRUE` are displayed.
- The website refreshes the Google Sheet every 60 seconds.
- No start/end dates, admin panel, database, or backend are required.
- Build using `npm run build`; static output is generated in `out/`.
