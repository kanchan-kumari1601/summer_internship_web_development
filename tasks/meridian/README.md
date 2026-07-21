# Meridian — Responsive Business Website

A single-page responsive business site for a fictional product-design/growth consultancy, built with plain HTML, CSS, and vanilla JS — no framework, no build step.

## Structure

```
meridian/
├── index.html        All sections, linked by anchor nav
├── css/styles.css     Design tokens, layout, responsive rules
├── js/main.js         Mobile nav toggle + form validation
├── sitemap.xml
├── robots.txt
└── README.md
```

## Responsive layout: Flexbox + Grid

- **Grid**: hero (2-col), services cards, pricing cards, the asymmetric "Work" showcase (`grid-template-areas`), and the footer columns.
- **Flexbox**: header/nav, button groups, the process-step row (wraps naturally on narrower screens), and the testimonial row (horizontal scroll-snap on mobile).
- **Breakpoints**: layouts collapse to a single column under ~860px (hero, contact) and ~900px (work grid); the nav switches to a toggled mobile menu under 760px. Everything else uses `clamp()` type scales and `auto-fit`/`minmax()` grids, so most sections reflow without a hard breakpoint at all.

## Color scheme

- Cool off-white background (`#FAFAFC`) with near-black indigo ink (`#14121F`)
- Primary accent: violet (`#5B3DF6`) for links, primary buttons, hero accents
- Secondary accent: coral (`#FF6B5B`) for high-emphasis CTAs
- Tertiary accent: mint (`#00B899`) for tags and success states
- Typography: Space Grotesk (display), Inter (body), IBM Plex Mono (labels/stats)

All colors and type are defined once as CSS custom properties at the top of `styles.css` — change the palette by editing the `:root` block only.

## Forms & validation

The contact form (`#contact`) validates name, email, company stage, message, and a consent checkbox — live on blur/input and again on submit, with per-field error text and an `aria-live` status banner. No backend is wired up; wire `<form action>` to a real endpoint to actually receive submissions.

## Accessibility & SEO

Skip link, visible focus states, labeled fields with linked error text, `aria-current`/`aria-expanded` on nav, `prefers-reduced-motion` support, unique meta description, canonical URL, Open Graph tags, JSON-LD `ProfessionalService` structured data, `sitemap.xml`, `robots.txt`.

## Before you launch

1. Replace `meridian.example` in the canonical link, Open Graph tags, and JSON-LD with your real domain.
2. Swap the placeholder name, address, phone, pricing, and testimonials for real ones.
3. Point the contact form at a real submission endpoint.
4. Replace the inline SVG illustrations with real product screenshots if you have them.
