# SEO notes — Hesham Sultan law site

Static on-site SEO only: no SSR, no new dependency, no backend change.
Live domain: https://hesham-sultan-lawyer.vercel.app (canonical).
Old domain https://heshamfront.vercel.app still serves the site.

## What was added

- `public/robots.txt` — allow-all crawling (unchanged) + a `Sitemap:` line
  pointing to https://hesham-sultan-lawyer.vercel.app/sitemap.xml.
- `public/sitemap.xml` (new) — the two public content pages only:
  - `/` (priority 1.0, weekly) and `/legislations` (priority 0.8, monthly),
    both with lastmod 2026-12-05.
- `public/index.html` head:
  - Updated meta description (no mention of the removed "مبادئ وأحكام" page):
    Hesham Sultan, cassation lawyer, +40 years experience, cassation services
    and legislations, office in Shubra El-Kheima.
  - Canonical link to https://hesham-sultan-lawyer.vercel.app/ — this also
    tells Google to prefer the new domain over the old heshamfront domain.
  - Open Graph tags (website, title, description, url, image = /logoo.png,
    locale ar_EG) for link previews (WhatsApp, Facebook, …).
  - JSON-LD structured data, @type `LegalService`: name, description, url,
    telephone +201000192918, address (مساكن حجازي - امام محكمة شبرا الخيمة،
    شبرا الخيمة، EG), areaServed مصر, knowsAbout (النقض والفروع القانونية).
    Only facts already on the site — nothing invented. Note: `Attorney` was
    NOT used — schema.org deprecated it in 2024 in favour of `LegalService`,
    and Google no longer honours it for rich results.

## Why only 2 pages are in the sitemap

Everything else is either behind login (`/cassation-memos`, `/add-file`,
all admin pages) or a leftover car-marketplace page (`/carshop`,
`/maintenance`, `/schools`, `/mycart`, `/payment`, `/shopLogin`) that must
never be indexed. `/login` is intentionally excluded — it is a utility page,
not content. If a public content page is added later, add it here and bump
its lastmod.

## vercel.json — no change needed

The catch-all rewrite `/(.*)` → `/index.html` does NOT swallow
`/robots.txt` or `/sitemap.xml`: Vercel serves files that exist in the
build output before applying rewrites. This is already proven live on this
exact deployment — `/hesham.jpg`, `/favicon.ico` and `/logoo.png` all return
200 under the same catch-all (the earlier `/files/:id` fix was different:
that path is a dynamic API route, not a static file, so it needed an
explicit rewrite entry). The parent should still verify both URLs live
after deploy.

## SPA caveat

The site is client-rendered, so Googlebot renders the JavaScript to index
the page content — the static head tags above are what search engines get
first. Indexing is not instant: expect days to weeks after the sitemap is
submitted.

## Remaining manual step (Google Search Console)

Only the owner can do this — it needs his Google account:

1. Open https://search.google.com/search-console and add the property
   `https://hesham-sultan-lawyer.vercel.app` (URL-prefix property).
2. Verify ownership — the easiest method is the HTML tag: Search Console
   gives a `<meta name="google-site-verification" content="...">` tag to
   add to `public/index.html` (then push + deploy). The DNS or HTML-file
   methods work too.
3. In Search Console → Sitemaps, submit
   `https://hesham-sultan-lawyer.vercel.app/sitemap.xml`.
4. After a few days, check Coverage / Pages to confirm Google indexed `/`
   and `/legislations`, and request indexing for `/` if it is still missing.
