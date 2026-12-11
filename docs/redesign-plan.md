# Redesign plan: Darkroom

**Date:** 2026-12-06
**Last updated:** 2026-12-11

Takusa Verse is becoming a photography community where people show their photos in creative ways. Blogging stays.

## The idea

The site is styled after a **darkroom and the tools photographers really use**: the warm, dim room under a red safelight, contact sheets with frame numbers, grease-pencil circles marking the shots to print, and the printing along a film's edge.

It isn't a generic "dark mode with a red accent". Each choice below comes from that world, and each has a job:

- **The safelight** is a soft red glow, the only light in the room. It is not a bright button colour.
- **Contact sheets** are the grid: frames in a row with numbers under them.
- **Grease pencil** marks the picks: a hand-drawn red circle around featured work. This is the one memorable thing, used sparingly.
- **Film-edge printing** carries the data: frame numbers, dates and camera settings set like the text printed along a film's rebate.

Photos are always the brightest thing on the page. The interface stays dim and quiet around them.

## Tokens

### Colour

| Name | Hex | Role |
|---|---|---|
| Umber | `#1b1512` | Page background. A brown-black like a darkroom wall, not neutral grey or pure black |
| Tray | `#251d18` | Raised surfaces: cards, inputs, menus |
| Silver | `#e6dfd4` | Main text. The warm white of a silver gelatin print |
| Fog | `#8f857b` | Secondary text and borders. "Fog" is a darkroom word for unwanted grey |
| Safelight | `#c0392b` | The single accent: grease-pencil marks, active states, the glow |
| Baryta | `#f1ede6` | Light theme background, like fibre-based photo paper |

These are mapped onto Tailwind's `slate` and `rose` scales in `globals.css`, so pages not redesigned yet change colour immediately. Each page then gets rebuilt properly in its own phase.

### Type

One family, **Archivo**, in different widths. Archivo is a variable font with a width axis, so a single family covers every role:

| Role | Setting | Why |
|---|---|---|
| Headlines | Archivo condensed (width 62–75), heavy | Tall and narrow like film-box and darkroom-chemical labels |
| Body and interface | Archivo normal width | Plain and very readable |
| Data: frame numbers, camera settings, dates | Archivo condensed, tabular numbers | Like the printing on a film's edge. Used instead of a generic monospace font |

Type scale (in rem): 0.75, 0.875, 1, 1.25, 1.75, 2.5, 4, 6.5. Body line length stays under about 70 characters.

### Shape and depth

- **Photos have square corners**, like prints. Interface controls get a small radius (6px), so the two never look alike.
- **No drop shadows** on cards. Depth comes from the Umber/Tray contrast and the safelight glow.

## Layout principles

1. **Photos first.** The photo is the largest element in every section, and text sits beside or below it, never on top of busy parts.
2. **Left-aligned** text throughout. Only the hero headline is centred, over the corridor.
3. **One motion moment per page.** On the landing page that's the hero corridor; everything else moves only when the visitor scrolls or acts.
4. **Grease-pencil circles are rare.** At most two per screen, always meaning "this is a pick".
5. **Reduced motion is always respected,** focus is always visible, and every page works on phones.

## Landing page

```
┌──────────────────────────────────────────────┐
│ takusa          Explore  About   Log in [Join]│  quiet header
├──────────────────────────────────────────────┤
│   ▓ ▒ ░  photos flying out of the centre ░ ▒ ▓ │  Image Stream Hero
│   The photos, and the story behind them.     │  (corridor of photos)
│   [ Start sharing ]   Explore photos         │
├──────────────────────────────────────────────┤
│ Contact sheet                                │
│ ┌──┐┌──┐┌──┐┌──┐┌──┐┌──┐  12 13 14 15 16 17  │  frames + frame numbers
│ └──┘└(◯)┘└──┘└──┘└(◯)┘└──┘                   │  grease-pencil picks
│ "Post up to 10 frames"  "Tag them"  ...      │  text tiles (Softlife idea)
├──────────────────────────────────────────────┤
│ A series, not a single shot                  │
│   ▭▭▭▭▭  → spread into a fan on scroll        │  card fan (motion template idea)
├──────────────────────────────────────────────┤
│ Some moments move.                           │  clip strip: HoverPlayCard ×3
│ ●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●●● │  in a film strip with sprockets,
│ [ clip ] [   wide clip   ] [ clip ]  21 22 23 │  muted preview on hover / in view
├──────────────────────────────────────────────┤
│ Write about it too                           │  stories: article cards
├──────────────────────────────────────────────┤
│ Join, closing call to action, footer         │
└──────────────────────────────────────────────┘
```

Photos lead (hero, contact sheet, fan); clips and stories follow. The site is about sharing the moment, with photos in front.

## Phases

Each phase is its own branch and PR.

| Phase | What | Status |
|---|---|---|
| 0 | TypeScript alongside JavaScript, 21st/shadcn setup, `motion`, Darkroom tokens, fonts, new navbar and footer | Done, PR #11 |
| 1 | Landing page | Done, PR #11 |
| – | About pages restyled | Done, PR #12 |
| 2 | Explore | Done, PR #13, in a different form (below) |
| – | Logo, icons, metadata and SEO | Done, PR #14 |
| 3 | Post page: large viewer, a series shown as expanding strips, comments | Viewer done, PR #15 (below); comments not restyled yet |
| 4 | Profile: gallery with Photos and Stories tabs | Next |
| 5 | Composer as a full-screen flow; login, register and comments restyled | |
| Later | Weekly photo prompts, groups, public profiles | Needs product decisions |

### What changed from the plan

- **Explore (PR #13)** stayed a single-column feed rather than a Hero Carousel and masonry grid. It has filters for kind (photos, stories, clips) and tag, kept in the address, and loads more posts as you scroll. Clips play in the feed with play, volume and fullscreen controls; the volume is remembered across clips. Camera details show on the film-edge line.
- **Photo viewer (PR #15):** clicking a photo opens a full-screen coverflow, adapted from the ruixen.ui [Coverflow Carousel](https://21st.dev/@ruixen.ui/components/coverflow-carousel). It replaced the earlier zoom-and-pan viewer and its thumbnail strip. Photos are shown whole, only photos near the centre load, and Cloudinary photos load as a copy at most 1400px wide. There is no zoom to full size; add one if people ask for it. The same viewer serves the feed and the post page, which covers phase 3's large viewer. The expanding strips were not built.
- **Logo (PR #14):** the Talking Print mark, as inline SVG built from the kit masters. The navbar uses the symbol with "takusa"; the footer and 404 page use the full logo. Explore, posts and profiles stay login-only, so only the landing and About pages are indexed.

## Decisions and open questions

- **TypeScript alongside JavaScript.** New and redesigned files are `.tsx`; the rest converts in a later PR once the redesign is done.
- **21st components are used for structure and behaviour, then restyled with these tokens.** The free 21st plan allows 2 component downloads a day, so pick carefully. Used so far, all by ruixen.ui: Image Stream Hero, HoverPlayCard and Coverflow Carousel.
- **Landing page photos are stand-ins for now:** Unsplash photos via Picsum, credited to their photographers. Showing real community photos to logged-out visitors would make posts public that are currently login-only, so that needs a decision first.
- **Clips on the landing page** use HoverPlayCard by ruixen.ui (https://21st.dev/@ruixen.ui/components/hover-play-card), adapted: `motion` instead of `framer-motion`, a plain button, playback when in view on touch screens, no autoplay with reduced motion. Files load only when a clip plays (`preload="none"`).
- **Landing page clips are stand-ins:** free Pexels videos, linked to Pexels' own 540p and 720p files and credited to their videographers. Posters are single frames in `public/landing/`.
- **A post is still up to 10 photos or one video, not both.** The landing page says "post a clip" to match. Later: allow a video alongside photos in one post (model, API, composer and post view).
