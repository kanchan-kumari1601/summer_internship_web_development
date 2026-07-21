# Anvil & Oak Woodworks — Multi-Page Website

A 5-page static website template (Home, About, Services, Gallery, Contact) built with plain HTML, CSS, and vanilla JS. No build step, no framework — open any page directly in a browser.

## Structure

```
anvil-oak/
├── index.html        Home
├── about.html         About the shop
├── services.html      Services + process timeline
├── gallery.html        Portfolio grid
├── contact.html       Contact page with validated quote-request form
├── css/styles.css     All styling, driven by CSS custom properties
├── js/main.js         Mobile nav toggle + form validation
├── sitemap.xml         SEO sitemap
├── robots.txt          Crawler rules
└── README.md
```

## What's implemented

**Pages (5):** Home, About, Services, Gallery, Contact — shared header/nav/footer, each with its own `<title>` and meta description.

**Forms with validation** (`contact.html` + `js/main.js`):
- Required text, email, phone, textarea, select, radio group, and checkbox fields
- Real-time validation on blur/input, plus a full check on submit
- Errors shown per-field via `role="alert"` regions linked with `aria-describedby`
- A live `role="status"` banner announces overall success/failure
- Uses HTML5 attributes (`required`, `minlength`, `maxlength`, `type="email"`, `type="tel"`) as a baseline, with matching JS checks and custom messages layered on top
- No backend is wired up — submitting shows a success state and resets the form. Point the `<form action>` at your own endpoint to actually send data.

**Semantic HTML:** `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<figure>/<figcaption>`, `<address>`, `<fieldset>/<legend>`, `<footer>` are used throughout instead of generic `<div>`s.

**Accessibility:**
- Skip-to-content link on every page
- Visible focus outlines (never suppressed)
- Labels tied to every form control, error text linked via `aria-describedby`
- `aria-current="page"` on the active nav link
- `aria-expanded` on the mobile menu button
- Color contrast checked against WCAG AA for body text
- `prefers-reduced-motion` respected (smooth scroll and transitions disabled)
- Alt text / `<title>` on every inline SVG illustration

**SEO:**
- Unique `<title>` and meta description per page
- Canonical URLs, Open Graph tags
- `sitemap.xml` and `robots.txt`
- JSON-LD `LocalBusiness`/`FurnitureStore` structured data on the home page
- Single `<h1>` per page, logical heading order

## Before you launch

1. Replace `anvilandoak.example` in every `<link rel="canonical">`, Open Graph tag, and the JSON-LD block with your real domain.
2. Swap the placeholder address, phone, and email for real ones.
3. Point `<form action="#" method="post">` in `contact.html` at a real form-handling endpoint (a backend route, or a service like Formspree/Netlify Forms), and remove `event.preventDefault()`'s simulated success in `main.js` once real submission is wired up.
4. Replace the inline SVG illustrations with real photography if you have it — just keep meaningful `alt` text or an SVG `<title>` either way.
