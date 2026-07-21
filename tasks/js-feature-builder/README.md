# Fathom &amp; Field Supply Co. — Expedition Ledger

A single-file JavaScript app built for **Project: JavaScript Feature Builder**.
Open `index.html` in any browser — no build step, no dependencies to install.

## Features

**To-Do Application** (Checklist tab)
- Add items with a priority level (low / medium / high)
- Mark complete, delete, and filter by All / Active / Completed
- Live "X of Y packed" summary

**Search &amp; Filter System** (Supply Catalog tab)
- Free-text search across product names
- Category filter chips (built dynamically from the loaded data)
- Sort by price (asc/desc) or name
- Combines search + filter + sort simultaneously; shows a "no results" state

**Cart System**
- Add to cart from any product card, quantity stepper, remove line items
- Slide-in drawer with live subtotal and item count badge
- Async checkout flow with a loading state and a generated confirmation number

**Async data handling**
- The catalog "loads" via a simulated network call (`Promise` + `setTimeout`) with a
  shimmering skeleton-loading state
- ~15% of loads randomly simulate a failed request, surfacing an error message and a
  **Retry** button — demonstrating `try/catch` around `async/await` rather than just the
  happy path
- Checkout is a second independent async call with its own loading/disabled button state
  and error handling (e.g. submitting an empty cart)

## Files
- `index.html` — all markup, styling, and JavaScript in one file.
