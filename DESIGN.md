# Design guide

A calm, plain, trustworthy clinic site. One accent colour, lots of white, large readable text.

## Type
- Headings: Literata, weight 600. Body: Public Sans. Both via `next/font`.
- Tabular numbers everywhere (times, fees, phone numbers line up).
- Body text at least 17px on phones.

## Colour
| Role | Value |
|---|---|
| Page | `#ffffff` |
| Accent (links, buttons, focus) | `#0b6b73` |
| Tint (callouts, footer) | `#eef6f6` |
| Text | `#1a1f1f` |
| Secondary text | `#4a5555` (at least 4.5:1 on white) |

Tokens live in `src/app/globals.css` (`accent`, `tint`, `ink`, `secondary`).

## Interaction and accessibility
- Tap targets at least 44px. Focus rings are visible, 3px, in the accent colour.
- Real labels on every field, errors announced with `role="alert"`, keyboard operable throughout.
- Respect `prefers-reduced-motion`.

## Do not use
Purple, gradients, glow, glass effects, emoji icons, rows of three identical cards, everything centred, slogans, fake reviews or statistics, photos of people.

## Doctors
Shown as initials in a ring, never photos.

## Demo framing
A banner on every page says: "Demo: please don't enter real details. Everything here is made up." The footer credits the builder and links to https://abhishekrana.dev/#contact.
