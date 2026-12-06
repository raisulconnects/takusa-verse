# Decision: photo post data

**Date:** 2026-12-06
**Status:** Accepted, not yet built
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

- **Photo posts** need at least 1 image and at most 10.
- **Stories** need text. Images are optional.
- `width` and `height` are required for every image, because the layout depends on them.
- `url` must be an `https://res.cloudinary.com/<our cloud>/…` URL. The server rejects anything else.
- `exif`, `color` and `alt` are optional. Posts without them must still display correctly.
- Tags are lowercased and trimmed, with duplicates removed. A post can have at most 10.

## Existing posts

- A one-time migration script copies `imageUrl` into `images[0]`, gets the image's size from Cloudinary, and works out its `publicId` from the URL.
- Posts with an image become `kind: "photo"`. Text-only posts become `kind: "story"`.
- Until the migration has run, the code reads both formats. `imageUrl` is dropped after the migration.

## Options not chosen

- **A separate `Photo` collection that posts reference.** It would make "all photos by a user" queries easier. But photos are always shown with their post, so this adds joins and two-step writes for no current benefit. We can revisit it if photos are ever reused across posts or albums.
- **Saving only the URL and fetching sizes when a page loads.** Every page view would make extra requests to Cloudinary, and the layout would still jump.
- **No photo limit per post.** It risks huge documents and very slow posts. Ten covers series and carousels.

## Related

- Signed uploads (audit item S8) are a separate change on this branch. Only logged-in users will be able to upload, and the server will check that each URL belongs to our cloud.
