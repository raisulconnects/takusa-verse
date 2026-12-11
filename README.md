<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-on-dark.svg">
  <img src="docs/images/logo.svg" alt="Takusa Verse" width="320">
</picture>

**The photos, and the story behind them.**

A place to share a moment the way you remember it: the photos, a clip, and the story behind it.

[Live site](https://takusa-verse.vercel.app) · [Design](docs/redesign-plan.md) · [Reference](docs/reference.md)

![Next.js 15](https://img.shields.io/badge/Next.js-15-000?logo=nextdotjs) ![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white) ![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white) ![MongoDB](https://img.shields.io/badge/MongoDB-47a248?logo=mongodb&logoColor=white)

</div>

![The landing page: a corridor of photos under the headline "The photos, and the story behind them."](docs/images/landing.jpg)

## About

Takusa Verse started as a blog and is becoming a photography community. Writing stays: a post can be photos, a short clip, or a story.

The design is called **Darkroom**: the warm, dim room under a red safelight, contact sheets with frame numbers, grease-pencil circles around the picks, and camera settings set like the printing along a film's edge. The photos are always the brightest thing on the page. See [the design plan](docs/redesign-plan.md).

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/images/explore-dark.jpg" alt="Explore in the dark theme: filters for photos, stories and clips, the composer, and a three-photo post with its camera details"></td>
    <td width="50%"><img src="docs/images/explore-light.jpg" alt="The same Explore page in the light theme"></td>
  </tr>
  <tr>
    <td align="center"><sub>Explore, dark theme</sub></td>
    <td align="center"><sub>Light theme</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/viewer.jpg" alt="The photo viewer: a coverflow with the selected photo in the middle, its caption and camera settings below"></td>
    <td width="50%"><img src="docs/images/post.jpg" alt="A post page with its photos, title, tags and comments"></td>
  </tr>
  <tr>
    <td align="center"><sub>The photo viewer, with each photo's camera settings</sub></td>
    <td align="center"><sub>A post and its comments</sub></td>
  </tr>
</table>

<sub>Screenshots use test posts with stand-in photos from Unsplash, via Picsum.</sub>

## Features

- **Photo posts** of up to 10 photos with alt text. The camera, lens, aperture, shutter speed and ISO are read from each photo when it's uploaded.
- **Clips:** a video per post, with play, volume and fullscreen controls in the feed. The volume you choose is remembered.
- **Stories:** text posts with an optional title, set like short articles with a drop cap. Short notes become pull quotes.
- **Explore:** an editorial feed with no cards: large photos, titles in the condensed display type, and hairlines between posts. Filter by photos, stories, clips or a tag, with more posts loading as you scroll. Posts come up from grey into colour as they scroll into view, like a print in the developer tray, over a faint film grain.
- **Profiles:** every member has a page with a bio, a picture and stats; a cover photo chosen from their own photos; a fan of pinned photos; and tabs for photos, stories and clips.
- **Photo viewer:** a full-screen coverflow. Drag, swipe, use the arrow keys, or click a side photo to bring it to the centre.
- **Tags, likes and comments,** with instant updates. Comments spring in one after another.
- **Navigation:** on wider screens a red fill rises through a link as you hover it, and a small red dot marks the current page. On phones a menu opens under the header with the links in big display type, and it works by keyboard.
- **Accounts:** email and password, with rate limits on logins, sign-ups and uploads. Explore, posts and profiles are for members only.
- **Light and dark themes,** reduced motion respected, and pages that work on phones.
- **SEO:** titles and descriptions per page, share cards, `robots.txt`, a sitemap and structured data.

## Tech stack

| | |
|---|---|
| Framework | Next.js 15 (App Router, Turbopack), React 19, TypeScript alongside JavaScript |
| Styling | Tailwind CSS 4, Archivo (one variable font in several widths), Motion for React |
| Data | MongoDB with Mongoose, SWR |
| Auth | NextAuth.js (JWT), bcrypt |
| Media | Cloudinary (direct signed uploads), Video.js 10 |
| Hosting | Vercel, Vercel Analytics |

Some components are adapted from other people's work, restyled for the site and credited in their files:

- From [21st.dev](https://21st.dev): [Image Stream Hero](https://21st.dev/@ruixen.ui/components/image-stream-hero), [HoverPlayCard](https://21st.dev/@ruixen.ui/components/hover-play-card) and [Coverflow Carousel](https://21st.dev/@ruixen.ui/components/coverflow-carousel) by ruixen.ui; [Portfolio Gallery](https://21st.dev/@isaiahbjork/components/portfolio-gallery) by isaiahbjork (the pinned-photo fan); and [Gallery Grid with Lightbox](https://21st.dev/@moumensoliman/components/gallery-grid-block-shadcnui) by moumensoliman (the profile photo grid).
- From [React Bits](https://reactbits.dev) by David Haz (MIT + Commons Clause): [Fade Content](https://reactbits.dev/animations/fade-content) (the develop effect), [Noise](https://reactbits.dev/animations/noise) (film grain), [Line Sidebar](https://reactbits.dev/components/line-sidebar) (feed filters), [Animated List](https://reactbits.dev/components/animated-list) (comments), [Pill Nav](https://reactbits.dev/components/pill-nav) and [Staggered Menu](https://reactbits.dev/components/staggered-menu) (navigation). The animations run on CSS transitions, so there is no GSAP.

## Getting started

You need Node.js 18.18 or later, MongoDB (local or Atlas) and a Cloudinary account.

```bash
git clone https://github.com/raisulconnects/takusa-verse.git
cd takusa-verse
npm install
```

Create `.env.local` in the project root:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/takusa
NEXTAUTH_SECRET=a_long_random_string
NEXTAUTH_URL=http://localhost:3000

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Optional: the public address for canonical links, the sitemap and share
# cards. Defaults to https://takusa-verse.vercel.app
NEXT_PUBLIC_SITE_URL=
```

Then run `npm run dev` and open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type check |

## Project structure

```
src/
  app/              Pages, API routes, metadata, robots.txt, sitemap
  components/
    landing/        Landing page sections
    feed/           Feed, post, filters, clip player
    profile/        Profile page, cover, pinned fan, photo grid, editing
    site/           Navbar, phone menu, footer, logo
    ui/             Avatar, carousel, develop, film grain, sidebar, list
    darkroom/       Grease-pencil circle, film-edge helpers
    videojs/        Video.js player and skin
  middleware.js     Members-only routes
models/             User, Post, Comment, RateLimit
lib/                Database, auth, Cloudinary, limits, rate limits
scripts/            One-off database scripts
docs/               Design, data decisions and reference
```

## Docs

- [Design plan](docs/redesign-plan.md): the Darkroom design, its tokens and progress.
- [Reference](docs/reference.md): API routes, data models, limits and scripts.
- [Photo data](docs/photo-data-decision.md): how photo posts are stored.
- [Cloudinary and the migration](docs/cloudinary-and-migration.md): uploads, deletes, and running scripts against production.

## Deployment

Deployed on Vercel from `main`. Set the environment variables above in the Vercel project settings, with `NEXTAUTH_URL` set to the public address. Set `NEXT_PUBLIC_SITE_URL` if the site moves to its own domain.
