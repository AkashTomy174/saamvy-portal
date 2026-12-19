# Frontend (React 18 + Vite)

```bash
npm install
npm run dev        # http://localhost:5173, sample data
npm test
npm run build      # static files in dist/ (relative paths, works from any folder)
```

## Sample data or real API

`src/data/api.js` picks one:

- default: `src/data/mock.js`, an in-browser stand-in for the API using `src/data/seed.js`
  (SAMPLE DATA, kept in localStorage). This is what the preview runs.
- `VITE_USE_API=true` with `VITE_API_URL=…` in `.env`: `src/data/http.js` talks to `../backend`
  with JWT (access + refresh tokens in localStorage). It converts snake_case to camelCase.

Both expose the same functions, so no screen changes between them.

## Where things are

- `src/components/Top.jsx` – header (now with "Partner login") and the hero with the Oceanic
  photo (`HeroPicture`, framer-motion scroll drift, phone crop under 820 px).
- `src/components/Sections.jsx` – first-site sections. The Products cards now read the admin's
  product list; the partner band links to the request form.
- `src/portal/Public.jsx` – sign in, request to become a partner, request status.
- `src/portal/Admin.jsx` – analytics, sales report, partners, products, entry log.
- `src/portal/Partner.jsx` – partner's sales report.
- `src/portal/charts.jsx` – daily bars, ranked bars, channel split (no chart library).
- `src/lib/pdf.js` – PDF with jsPDF + autotable; `src/lib/save.js` saves it (uses the preview's
  downloads permission inside Claude, a normal download link elsewhere).
- `src/i18n/strings.js` – site copy (EN/ML/HI); `src/i18n/portal.js` – partner screens copy.

Images: first-site artwork from the client PDF (see the first project's README), hero photo
from the Oceanic Exports demo (`hero.webp`, `hero-phone.webp`).
