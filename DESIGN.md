# Design guide: Direction A, "Calm editorial"

A quiet, trustworthy neighbourhood clinic. Warm paper, deep ink, one green. Hairline rules instead of card grids, generous space, large readable text.

## Tokens
Defined in `src/app/globals.css` (`--a-*` custom properties and Tailwind theme colours).

| Role | Value | Contrast |
|---|---|---|
| Ink (text) | `#1E2B27` | 14.5:1 on paper |
| Paper (page) | `#FAF7F2` | |
| Muted (secondary text) | `#4F5C57` | 6.7:1 on paper |
| Green (buttons, links, focus) | `#1F5C4B` | 7.6:1 on paper, white on green 8.0:1 |
| Clay (small accent text only) | `#A8472E` | 5.4:1 on paper |
| Edge (UI borders) | `#7D8680` | 3.5:1 on paper (3:1 needed for UI) |
| Banner text | `#F4EFE6` on ink | 12.5:1 |

Use clay only for small accents such as eyebrows and step numbers. Never use it for body text or buttons.

## Type
- Headings: Fraunces 500. Body: Figtree. Both through `next/font`.
- Tabular numbers for times, fees and phone numbers.
- Body at least 16px; line height 1.6.

## Layout
- Content width 1120px, 8px spacing grid, radius 10px for surfaces, 999px for buttons and chips.
- Hairline-ruled lists, asymmetric split sections (one third heading, two thirds content), no rows of identical cards.
- Booking: numbered progress rail, steps in the middle, sticky "Your appointment" summary on the right. Below 1080px the rail goes horizontal and the confirm button sticks to the bottom.
- Header at 390px is one row: logo, "Book", and a "Menu" disclosure button (`aria-expanded`, `aria-controls`, Escape closes it and returns focus). Nothing wraps. No Admin link in the main nav; "Staff sign in" lives in the footer.

## Components
Buttons (filled green, ghost, danger), chips for days and times, hairline lists, summary panel, status pills, notices and alerts, skeleton rows, empty state with the courtyard illustration.

## States
- Loading: skeleton rows (`loading.tsx` for `/book`, `/appointments`, `/admin`). Error: `error.tsx`. Missing: `not-found.tsx`.
- Errors use `role="alert"`; success notices use `role="status"`.
- Taken times are crossed out and disabled; days we cannot offer say why.

## Accessibility
WCAG AA contrast, tap targets at least 44px, visible 3px green focus ring, skip link, real labels on every field, keyboard operable throughout, `prefers-reduced-motion` respected, no horizontal scroll at 390px.

## Imagery
- Original line illustration and logo mark only (courtyard arch with a tulsi sprig).
- Doctors are shown as initials in a ring. Free-licence or generated photos are allowed only with the licence recorded in this file, and are never shown as a named doctor.
- No invented reviews, ratings or statistics.
- It must not look AI-made: no gradients, glow, glass, purple, emoji icons or stock-photo smiles.

## Demo notice: one banner
The only demo notice is the top banner on every page, in the root layout: "This site is for demonstration purposes only. Please do not enter real personal details." No other user-visible text, title or description says "demo", "made up", "sample" or "fictional", and there is no builder credit. The site is `noindex` (root metadata and `robots.ts`).
