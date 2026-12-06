# Cloudinary setup and the photo migration

**Last updated:** 2026-12-06

Decisions and a record of what was done for media storage on Cloudinary and the move to multi-photo posts. The data format itself is in [photo-data-decision.md](photo-data-decision.md).

**Contents**

1. [Current state](#1-current-state)
2. [Cloudinary account and keys](#2-cloudinary-account-and-keys)
3. [Uploads](#3-uploads)
4. [Deleting posts](#4-deleting-posts)
5. [Production migration, 2026-12-06](#5-production-migration-2026-12-06)
6. [Running scripts against production](#6-running-scripts-against-production)
7. [Restoring from a backup](#7-restoring-from-a-backup)
8. [Still to do](#8-still-to-do)

---

## 1. Current state

| | |
|---|---|
| Photos per post | Up to 10, stored in `images[]` |
| Upload method | Signed by our server, per user folder |
| Old unsigned upload | Closed: the `takusa_blog` preset is now signed |
| Deleting a post | Also deletes its photos and video on Cloudinary |
| Production data | Migrated on 2026-12-06, all 105 posts |
| Code shipped in | PR #10, merged as `2c16521` |

---

## 2. Cloudinary account and keys

- **Cloud name:** `dh5r86rqw`. It's public: it appears in every photo URL.
- **API key and secret:** a key pair made just for this site, named `takusa-server`. The account's other keys are untouched, so this one can be revoked without breaking anything else.
- **Where they're set:**
  - locally in `.env.local` (git ignores it);
  - in production as Vercel environment variables.

  ```
  CLOUDINARY_CLOUD_NAME=dh5r86rqw
  CLOUDINARY_API_KEY=...
  CLOUDINARY_API_SECRET=...
  ```
- **Only the server uses the secret.** It never goes to the browser or into the code.

> **Tip:** a Cloudinary API secret is 27 characters long. The first time it was set up, extra digits were copied in front of it, and Cloudinary answered "Invalid Signature" / "api_secret mismatch". If you see those errors, check the length first.

---

## 3. Uploads

### Decision: signed uploads only

**Before,** the browser uploaded straight to Cloudinary using the unsigned preset `takusa_blog`. The preset name was visible in the site's JavaScript, so anyone could upload any file to the account without logging in.

**Now:**

1. The browser asks `POST /api/uploads/sign` for upload parameters. It must be logged in, and each user can ask at most 30 times per 15 minutes.
2. The server signs parameters that fix:
   - the folder: `takusa/u/<userId>/`;
   - the allowed formats: photo formats, or video formats;
   - for photos, a request to also return the size, main colour and camera data.
3. The browser uploads to Cloudinary with those parameters. Cloudinary refuses the upload if any of them is changed.
4. The browser sends the post with each upload's `publicId`, `version`, `format` and `signature`. The server checks the signature against our secret and the user's folder, then builds the URL itself.

Folder layout on Cloudinary:

```
takusa/u/<userId>/<random id>    uploads since 2026-12-06
<random id>                      older uploads, in the root
```

### Decision: keep the old preset, but signed

The `takusa_blog` preset was **switched to signed rather than deleted**. A signed preset can only be used by someone holding the API secret, so it can no longer be used to upload from outside. Keeping it costs nothing, and existing files never depended on it.

Checked on 2026-12-06:
- all three presets (`ml_default`, `takusa_blog`, `cloud-store`) are signed;
- an upload that only names `takusa_blog` is refused with *"Upload preset must be whitelisted for unsigned uploads"*.

**Rule for the future:** don't create unsigned presets. New upload features should go through `/api/uploads/sign`.

---

## 4. Deleting posts

### Decision: delete the files with the post

When a post is deleted, its photos and video are deleted from Cloudinary, and its cached copies are cleared too (`invalidate`), so the links stop working everywhere.

- **The post is deleted first.** If Cloudinary then fails, the error is logged on the server and the user still sees the post as deleted. A failed file delete never brings a post back.
- **Only files on our cloud are touched.** URLs anywhere else are ignored.
- **Shared files are kept.** If another post still uses the same file, it isn't deleted. Files are compared by Cloudinary type and ID, not by URL text, because the same file can appear under different URLs (with or without a version or resize step).

---

## 5. Production migration, 2026-12-06

### What it did

`scripts/migrate-photo-posts.mjs` converted older posts to the multi-photo format:

- `imageUrl` moved into `images[0]`, with the photo's size, main colour and camera data read from Cloudinary;
- the old `imageUrl` was removed from those posts;
- every post got a `kind`: `photo` if it has photos, otherwise `story`.

Nothing on Cloudinary was changed.

### Order of steps (and why)

1. Merge PR #10 and wait for the Vercel production deploy to finish.
2. Back up the whole production database.
3. Dry run, then check the numbers independently.
4. Apply, then check against the backup.

The deploy had to come first. The code live before PR #10 only knew `imageUrl`, so migrating earlier would have hidden every old photo until the deploy finished. The new code reads both formats, so after the deploy it was safe.

### Results

| | Posts |
|---|---|
| Photo posts: photo moved into `images`, `kind: "photo"` | 45 |
| Text-only posts: `kind: "story"` | 41 |
| Video posts: `kind: "story"`, video untouched | 19 |
| **Total** | **105** |

- All 45 photos got their size and main colour, and 7 also had camera data.
- A second run reported "Nothing to convert".
- Comparing every post with the backup: photo URLs unchanged, and author, title, text, likes, comments, video and dates identical on all 105.
- **Expected leftover:** 33 story posts still have `imageUrl: null`. The old code saved `null` when a post had no photo. It has no effect, and the field goes when the `imageUrl` fallback is removed (see [Still to do](#8-still-to-do)).

### Backups taken

| Backup | Where | What it holds |
|---|---|---|
| Full database dump (`mongodump`) | `H:\My Github Projects\takusa-backups\prod-before-photo-migration-20261206-135517.archive.gz` | Every collection: 105 posts, 22 users, 38 comments, 1 rate-limit entry. Verified by restoring it into a separate local database and comparing counts. |
| Script backup | `photo-migration-backup-1796543783369.json` in the project folder (git ignores it) | The original fields of the 105 changed posts |

Both are **outside version control on purpose**. The full dump contains users' emails and password hashes, so keep it private and don't upload it anywhere public.

---

## 6. Running scripts against production

The migration was run from a developer PC straight against MongoDB Atlas. Atlas accepts connections from anywhere that has the connection string and an allowed IP address.

**Checklist:**

- [ ] The new code is deployed first, if the script depends on it.
- [ ] Back up the database first (see the `mongodump` command below).
- [ ] Point `MONGODB_URI` at production **only for the run**. Either:
  - set it in the terminal: PowerShell `$env:MONGODB_URI = '...'`, or
  - put it in `.env.local` temporarily.

  `--env-file` never overrides a variable already set in the terminal.
- [ ] **Stop the local dev server** while `.env.local` points at production, or it will read and write live data.
- [ ] Do a dry run first. Check the first line shows the Atlas cluster and `takusaBlogDatabase`, not `127.0.0.1`.
- [ ] Apply, then run again: it should report nothing left to do.
- [ ] Switch `MONGODB_URI` back to `mongodb://127.0.0.1:27017/takusa` and clear any terminal variable.
- [ ] If the connection times out, add your IP in **Atlas → Network Access**.

**Backup command** (uses the Docker Mongo container from `docker-compose.yml`, which includes the MongoDB tools):

```bash
docker exec -e URI="<atlas uri>" takusa-mongo sh -c 'mongodump --uri="$URI" --archive --gzip --quiet' > ../takusa-backups/<name>.archive.gz
```

**Never paste the connection string into chats, issues or commits.** It contains the database password.

---

## 7. Restoring from a backup

**Check a backup** without touching anything real, by restoring it into a separate local database:

```bash
docker exec -i takusa-mongo sh -c 'mongorestore --archive --gzip --drop --nsFrom="takusaBlogDatabase.*" --nsTo="prod_backup_check.*"' < <file>.archive.gz
```

**Roll production back.** This is a last resort: `--drop` replaces every collection, so anything written after the backup is lost.

```bash
docker exec -i -e URI="<atlas uri>" takusa-mongo sh -c 'mongorestore --uri="$URI" --archive --gzip --drop' < <file>.archive.gz
```

To undo only the photo migration, the script's JSON backup holds just the changed posts' original fields.

---

## 8. Still to do

- [ ] **Limit image hosts.** `next.config.mjs` lets the image optimizer load from any host. Every photo is on Cloudinary now, so allow only `res.cloudinary.com/dh5r86rqw/`. This is the remaining half of audit item S8.
- [ ] **Remove the `imageUrl` fallback.** Every database is migrated, so remove it from `lib/postImages.js`, the model, the delete route and the edit route. Also clear the 33 leftover `imageUrl: null` fields.
- [ ] **Clean up abandoned uploads.** Files uploaded for posts that were never published stay under `takusa/u/`. A cleanup job can delete files there that no post uses.
- [ ] **Delete the local `prod_backup_check` database** once it's no longer needed. The `.archive.gz` file is the backup that matters.
