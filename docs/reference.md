# Reference: API, data and limits

**Last updated:** 2026-12-11

Details for working on the code. For an overview and setup, see the [README](../README.md).

## API

Every route except registration needs a logged-in session.

| Method | Route | What it does |
|---|---|---|
| `POST` | `/api/register` | Create an account |
| `GET, POST` | `/api/auth/[...nextauth]` | NextAuth (login, session) |
| `GET` | `/api/posts/feed` | A page of the feed (below) |
| `POST` | `/api/posts` | Create a post |
| `GET` | `/api/posts/[id]` | One post |
| `PUT` | `/api/posts/[id]` | Like or unlike |
| `DELETE` | `/api/posts/[id]` | Delete a post and its unused Cloudinary files (author or admin) |
| `PUT` | `/api/posts/edit/[id]` | Edit a post (author only) |
| `GET` | `/api/comments?postId=[id]` | A post's comments |
| `POST` | `/api/comments` | Add a comment |
| `DELETE` | `/api/comments/[id]` | Delete a comment (author or admin) |
| `GET` | `/api/profilepost/[userId]` | A user's posts |
| `POST` | `/api/uploads/sign` | Signed parameters for uploading straight to Cloudinary |

### The feed

`GET /api/posts/feed` returns `{ posts, hasMore }`. Query parameters:

| Parameter | Meaning |
|---|---|
| `limit` | Posts per page, default 5 |
| `before`, `beforeId` | The date and id of the last post you have. Pages are "posts older than this", so posts added or deleted while scrolling don't shift the pages. |
| `kind` | `photos`, `stories` or `clips` |
| `tag` | One tag, e.g. `street` |

### Uploads

Photos and videos go straight from the browser to Cloudinary, into the user's own folder. `POST /api/uploads/sign` gives the signed parameters, valid for an hour and for several files. Camera details are read from each photo's metadata (`lib/exif.js`). See [cloudinary-and-migration.md](cloudinary-and-migration.md).

### Rate limits

Counted per window in MongoDB, in `lib/rateLimit.js`:

| What | Limit |
|---|---|
| Logins per account and address | 5 in 15 minutes |
| Logins per address | 20 in 15 minutes |
| Registrations per address | 10 an hour |
| Upload signatures per user | 30 in 15 minutes |

## Data

- **User:** `name`, `email` (unique), `password` (bcrypt hash), `role` (`admin` or empty).
- **Post:**
  - `user`, `kind` (`photo` or `story`), `title`, `post` (text), `tags`, `likes`, `comments`, `videoUrl`;
  - `images`: each with `url`, `publicId`, `width`, `height`, `color`, `alt` and `exif` (`camera`, `lens`, `aperture`, `shutter`, `iso`).

  See [photo-data-decision.md](photo-data-decision.md).
- **Comment:** `userId`, `postId`, `comment`.
- **RateLimit:** attempt counters that MongoDB deletes when they expire.

## Limits

From `lib/limits.js`, shared by the forms and the API:

| Limit | Value |
|---|---|
| Name | 50 characters |
| Password | at least 8 characters |
| Post text | 600 characters |
| Title | 150 characters |
| Comment | 500 characters |
| Alt text per photo | 300 characters |
| Photos per post | 10 |
| Tags per post | 10, up to 30 characters each |
| Photo file size | 10 MB |
| Video file size | 50 MB |

## Scripts

One-off database scripts in `scripts/`. Read [cloudinary-and-migration.md](cloudinary-and-migration.md) before running either against production.

- `migrate-photo-posts.mjs` moves old single-image posts to the photo format.
- `repair-comments.mjs` fixes comment links.
