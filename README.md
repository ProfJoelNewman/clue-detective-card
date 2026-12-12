# Clue Detective Card

**Tudor Mansion Noir** mobile-first digital detective notebook and smart deduction engine for playing the physical board game *Clue* (Cluedo) around the table.

## Live Phone App (GitHub Pages PWA)
- **URL:** `https://profjoelnewman.github.io/clue-detective-card/`
- **Install Full-Screen ("Add to Home Screen"):**
  - **iOS (Safari):** Tap **Share** → **Add to Home Screen**
  - **Android (Chrome):** Tap **⋮** → **Add to Home screen / Install app**

## Features
- **Tudor Mansion Noir Design:** Deep velvet charcoal (`#111318`), slate surfaces (`#1A1D24`), warm antique brass/gold (`#D4AF37`), crimson (`#B91C1C`) eliminations, and emerald (`#10B981`) confirmed deductions.
- **Classic, Modern & Custom Editions:** One-tap toggle between Classic (**Mrs. White**), Modern (**Dr. Orchid**), or custom card names across all 6 Suspects, 6 Weapons, and 9 Rooms.
- **2–6 Players & Starting Hand Setup:** Configure clockwise seating/turn order, token colors, optional dealt card counts, and your starting hand (automatically marked ✅ for you and ❌ for all other players).
- **Sticky 2D Mobile Detective Grid:** Large 44px+ touch targets, sticky player column initials, sticky left card labels, collapsible sections, and a crisp thumb-friendly cell quick-picker (or optional 1-tap cycle mode).
- **Confidential Envelope Summary Bar:** Always visible at the top with remaining unowned Suspects, Weapons, and Rooms—illuminating with a glowing gold **`READY TO ACCUSE`** badge whenever a category narrows to 1 possibility.
- **Turn & Suggestion Logger + Smart Deduction Engine:** Log who suggested `[Suspect, Weapon, Room]`, clockwise passes (`❌`), and cards shown (`✅` when shown to you, or a 3-card constraint when shown privately to another player). Automatically deduces cards when 2 of 3 possibilities in any constraint become `❌`.
- **Table-Ready Quality of Life:** One-tap **Peek Guard** privacy blur screen, full **Undo / Redo** history, chronological turn log, automatic `localStorage` persistence, and safe **"New Game (Keep Players)"** / **"Full Reset"** confirmations.

## Local Development

```bash
npm install
npm run dev      # Start Vite dev server
npm test         # Run Vitest unit & UI integration tests
npm run build    # Type-check & build production bundle to dist/
```
