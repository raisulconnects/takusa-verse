# Decision: photo post data

**Date:** 2026-12-06
**Status:** Shipped in PR #10. Production migrated on 2026-12-06
**Branch:** `feat/photo-data`

## Context

Takusa Verse is changing from a blogging site into a photography site where people show their photos in creative ways. Blogging stays.

A post can hold only one image today:

```js
{
  user, title, post, likes, comments,
  imageUrl: String,   // one image
  videoUrl: String,
}
```

This doesn't work for a photo site:

- **One photo per post.** No series, carousels or before/after posts.
- **No size information.** Cloudinary returns the width and height on upload and we drop them. A masonry or justified grid needs aspect ratios to reserve space, or the page jumps as photos load.
- **No camera details, tags or alt text.** Nothing to filter by, show or read aloud.
- **No Cloudinary `public_id`.** Managing a file later, for example deleting it with its post, means working the id back out of the URL.

## Decision

Posts get this shape:

```js
{
  user, title, likes, comments,
  post: String,                  // caption for a photo post, body for a story

  kind: "photo" | "story",       // photo post or blog post

  images: [                      // 0 to 10, in display order
    {
      url:      String,          // Cloudinary secure_url
      publicId: String,          // Cloudinary public_id
      width:    Number,          // pixels, from Cloudinary
      height:   Number,
      color:    String,          // main colour as "#rrggbb", optional
      alt:      String,          // description for screen readers, optional
      exif: {                    // optional, read from the file
        camera:   String,
        lens:     String,
        aperture: String,        // "f/2.8"
        shutter:  String,        // "1/250"
        iso:      Number,
      },
    },
  ],

  tags: [String],                // lowercase, for filtering Explore
  videoUrl: String,              // unchanged
}
```

### What each field is for

| Field | Used for |
|---|---|
| `kind` | Showing photo posts and stories separately, with blogging kept |
| `images[]` | Series, carousels and horizontal strips |
| `width`, `height` | Grids that reserve the right space, so the page doesn't jump |
| `color` | A placeholder while a photo loads, and the fade-in effect |
| `alt` | Accessibility |
| `exif` | The camera-settings strip in the Darkroom design |
| `tags` | Filter chips on Explore |
| `publicId` | Resizing and cropping on Cloudinary, and deleting the file with its post |

### Rules

- The server sets `kind`: `"photo"` when the post has photos, otherwise `"story"`. Clients don't send it.
- **Photo posts** have 1 to 10 photos. The caption is optional.
- **Stories** need text or a video.
- A post has photos or a video, not both. The composer enforces this; the API accepts both, so a later design can use it.
- `width` and `height` are required for every image, because the layout depends on them.
- The client never sends a URL. It sends the upload result (`publicId`, `version`, `format`, `signature`), and the server builds the URL after checking it (see "How uploads are checked").
- `exif`, `color` and `alt` are optional. Posts without them must still display correctly.
- Tags are lowercased and trimmed, with duplicates removed. A post can have at most 10.

## How uploads are checked

1. The browser asks `POST /api/uploads/sign` for upload parameters. Only logged-in users get them, at most 30 times per 15 minutes. They're signed with our Cloudinary secret, limited to photo or video formats, and fixed to the user's own folder, `takusa/u/<userId>/`. Cloudinary rejects an upload if any signed parameter is changed.
2. The browser uploads each file straight to Cloudinary. The response includes the size, main colour and camera data.
3. The browser sends the post with each file's `publicId`, `version`, `format` and `signature`. Cloudinary signs `public_id` and `version` in every upload response, so the server recomputes that signature to prove the upload is real. It also checks the file is in this user's folder, then builds the URL itself.

The size, colour and camera data come from the browser and aren't verified. A user can only get them wrong for their own photos, and checking each one with Cloudinary's admin API would use up its hourly limit.

HEIC and MOV files are saved with `.jpg` and `.mp4` URLs, so Cloudinary converts them into formats every browser can show.

## Existing posts

- `scripts/migrate-photo-posts.mjs` copies `imageUrl` into `images[0]`, gets the photo's size, main colour and camera data from Cloudinary, and works out its `publicId` from the URL. It does a dry run unless given `--apply`, writes a backup first, and can be run again safely. It stops early if Cloudinary's hourly limit for these lookups (about 500) runs low. It needs Node 22.12 or newer.
- Posts with an image become `kind: "photo"`. Text-only posts become `kind: "story"`.
- Until the migration has run, the code reads both formats through `lib/postImages.js`. Once every database is migrated, remove that fallback and the `imageUrl` field.
- A photo the script can't convert (not on our Cloudinary, or the file is gone) is listed and left as it is. It still displays through the fallback.

## Options not chosen

- **A separate `Photo` collection that posts reference.** It would make "all photos by a user" queries easier. But photos are always shown with their post, so this adds joins and two-step writes for no current benefit. We can revisit it if photos are ever reused across posts or albums.
- **Saving only the URL and fetching sizes when a page loads.** Every page view would make extra requests to Cloudinary, and the layout would still jump.
- **No photo limit per post.** It risks huge documents and very slow posts. Ten covers series and carousels.

## Related

- How Cloudinary is set up, and the record of the production migration (results, backups, how to restore): [cloudinary-and-migration.md](cloudinary-and-migration.md).
- Deleting a post deletes all its photos and its video from Cloudinary.
- Signed uploads fix half of audit item S8. The other half needs a dashboard change: **delete or disable the unsigned `takusa_blog` upload preset**, which still lets anyone upload. The image optimizer in `next.config.mjs` still accepts any HTTPS host too.

## Known gaps

- Files uploaded for a post that is then abandoned (the user removes a photo, closes the tab, or a later upload fails) stay on Cloudinary. A cleanup job can find files under `takusa/u/` that no post uses.
- An upload signature is valid for an hour and can be reused within that time, so the rate limit counts posts being uploaded, not individual files.
