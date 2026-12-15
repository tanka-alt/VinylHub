# VinylHub — vinyl record shop prototype

**Live:** https://vinylhub-ten.vercel.app

A working prototype of a vinyl record web shop: catalogue, filters, cart and checkout,
Vinyl Club member prices, user accounts and an admin panel for managing albums. The site
also has an AI support assistant that answers questions based on the catalogue.
The site is available in Estonian and English.

## Tech stack

| Part | Solution |
| --- | --- |
| Front end | HTML, CSS and JavaScript (no framework), a single page with hash-routed views (`#pood`, `#album/12`) |
| Database | Supabase Postgres — tables `albumid` (albums), `kogumikud` (collections), `profiles` |
| Authentication | Supabase Auth (email + password), roles: admin / club member / regular user |
| Permissions | Row Level Security: everyone can read, only admins can write (see `supabase/`) |
| Images | Supabase Storage (`albumipildid`), compressed to WebP in the browser before upload |
| AI assistant | Separate Express + Gemini service: [vinylhub-agent](https://github.com/tanka-alt/vinylhub-agent) |
| Hosting | Vercel |

## Features

- **Catalogue** — "Popular" (ranked by how often a record is added to a cart), "New arrivals",
  the Vinyl Archive (releases older than 10 years), genre, price and special-offer filters, search
- **Cart and checkout** — quantities, delivery fee (free from 50 €), four-step checkout;
  the cart is kept in `localStorage`
- **Vinyl Club** — members see club prices
- **Admin panel** — add, edit and delete albums, image gallery, highlight an "Album of the week"
  and recommendations, custom collections, user roles
- **Two languages** — Estonian and English (ET | EN switch in the header); the choice is remembered,
  and on the first visit the language follows the browser. Album descriptions have a separate
  English field
- **Resilience** — the catalogue is cached in the browser, so returning visitors see albums
  immediately; Supabase requests have a timeout and retries; a skeleton is shown while loading

## Project structure

```
index.html          page markup (all views)
css/style.css       styles
css/chat.css        chat assistant theme
js/app.js           application logic (routing, catalogue, cart, filters, account, admin)
js/chat.js          chat assistant setup
js/i18n.js          language switch and the Estonian → English dictionary
img/                hero background, gold texture and logo
logo-footer.svg     footer logo
supabase/           database schema and RLS policies (run in the Supabase SQL Editor)
vercel.json         cache headers for static files
```

The source language of the project is Estonian, so identifiers and code comments are in Estonian.

## Running locally

There is no build step — any static server works:

```
python -m http.server 5174
```

Then open http://localhost:5174. The Supabase URL and the public (*publishable*) key live in
`js/app.js`; that key is meant for the browser, and all write access is restricted by RLS policies.

The chat assistant does not respond locally, because the AI service only accepts requests from
the live domain (CORS) — try it at https://vinylhub-ten.vercel.app.

## Hosting

Hosted on Vercel and connected to this repository — every push to `main` deploys automatically.

## License

© 2026 Tatjana Iljina. All rights reserved — you may view the code, but not copy it or present
it as your own without permission. See [LICENSE](LICENSE).
