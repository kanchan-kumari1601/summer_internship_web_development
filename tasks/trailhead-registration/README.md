# Ridgeline 50K — Trail Permit Registration

A single-file interactive web app built for **Project 4: Interactive Web Application**.
Open `index.html` in any browser — no build step or server required.

## What it demonstrates

**Dynamic form validation**
- Real-time checks as you type: name format, email pattern, age (18+) from date of birth,
  phone digit count, and a 4-level password strength meter.
- Each field gets instant visual feedback (green/red border + inline message).
- The submit button stays disabled until every required field is valid.

**DOM-based updates**
- A live "trail permit" preview card on the right rebuilds itself from form state on every
  keystroke — name, distance, contact info, experience level, and opt-in tags all populate
  in place.
- A completion progress bar and percentage update continuously.
- A circular "PERMIT READY" stamp animates in only once all required fields pass validation.

**Event-driven interactions**
- Click-to-select distance chips, animated toggle switches (crew access, waitlist), and an
  activity log panel that timestamps each meaningful interaction (field completed, distance
  chosen, toggle flipped, form submitted) — all wired with `addEventListener`, no page reloads.

## Files
- `index.html` — everything (markup, CSS, JavaScript) in one file for easy portability.
