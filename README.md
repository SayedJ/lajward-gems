# Lajward Gems — concept website

Static site (`index.html`, `assets/`) plus one Vercel function (`api/quote.js`) that emails quote requests.

Environment variables (set in Vercel, never in code):
- `QUOTE_TO_EMAIL` – inbox that receives quote requests
- `RESEND_API_KEY` – Resend API key used to send the email
- `MIN_GRAMS` – optional, minimum order in grams (default 100)
