// Converts posts from before multi-photo support to the new format
// (docs/photo-data-decision.md):
//   - imageUrl moves into images[0], with its size, main colour and camera
//     data read from Cloudinary, and imageUrl is removed
//   - every post gets a kind: "photo" if it has photos, otherwise "story"
// Nothing on Cloudinary is changed. Running it again skips converted posts.
//
// Dry run (changes nothing, but does look photos up on Cloudinary):
//   node --env-file=.env.local scripts/migrate-photo-posts.mjs
// Apply, after writing a backup file to the current folder:
//   node --env-file=.env.local scripts/migrate-photo-posts.mjs --apply
// For another database, set MONGODB_URI and the CLOUDINARY_* values yourself
// and leave out --env-file.
//
// Needs Node 22.12 or newer: it reuses lib/cloudinary.js and lib/exif.js,
// which older versions can't load from a script.

import { writeFileSync } from "node:fs";
import mongoose from "mongoose";

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 12)) {
  console.error(`This script needs Node 22.12 or newer; this is Node ${process.versions.node}.`);
  process.exit(1);
}

// Loaded only after the version check, so older Node gets the message above
// instead of a syntax error
const { isCloudinaryConfigured, parseCloudinaryUrl } = await import("../lib/cloudinary.js");
const { default: parseExif } = await import("../lib/exif.js");

const apply = process.argv.includes("--apply");
const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not set.");
  process.exit(1);
}
if (!isCloudinaryConfigured()) {
  console.error("CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET must be set.");
  process.exit(1);
}

// Cloudinary's admin API allows about 500 lookups an hour
const RESERVE = 10;
let lookupsLeft = Infinity;

class OutOfLookups extends Error {}

// The photo's details, or null if Cloudinary doesn't have it
async function lookUp(publicId) {
  if (lookupsLeft <= RESERVE) throw new OutOfLookups();
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloud}/resources/image/upload/${publicId
      .split("/")
      .map(encodeURIComponent)
      .join("/")}?colors=true&media_metadata=true`,
    { headers: { Authorization: "Basic " + Buffer.from(`${key}:${secret}`).toString("base64") } }
  );
  const left = Number(res.headers.get("x-featureratelimit-remaining"));
  if (Number.isFinite(left)) lookupsLeft = left;

  if (res.status === 404) return null;
  if (res.status === 420 || res.status === 429) throw new OutOfLookups();
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Cloudinary: ${data.error?.message || res.status}`);
  return data;
}

try {
  await mongoose.connect(uri);
  const { db, host, name } = mongoose.connection;
  console.log(`Database "${name}" on ${host}`);
  const collection = db.collection("posts");

  const posts = await collection
    .find({}, { projection: { kind: 1, imageUrl: 1, images: 1 } })
    .toArray();

  const changes = []; // { before, filter, update }
  const problems = []; // { _id, imageUrl, reason }
  let stoppedEarly = false;

  for (const post of posts) {
    const images = post.images || [];
    const set = {};
    const unset = {};

    if (post.imageUrl && images.length === 0) {
      const asset = parseCloudinaryUrl(post.imageUrl);
      let details = null;
      if (asset?.resourceType === "image") {
        try {
          details = await lookUp(asset.publicId);
        } catch (e) {
          if (!(e instanceof OutOfLookups)) throw e;
          stoppedEarly = true;
          break;
        }
      }

      if (!asset || asset.resourceType !== "image") {
        problems.push({ _id: post._id, imageUrl: post.imageUrl, reason: "not a photo on our Cloudinary" });
      } else if (!details) {
        problems.push({ _id: post._id, imageUrl: post.imageUrl, reason: "the file is missing on Cloudinary" });
      } else {
        const exif = parseExif(details.media_metadata || details.image_metadata);
        set.images = [
          {
            url: post.imageUrl,
            publicId: asset.publicId,
            width: details.width,
            height: details.height,
            ...(details.colors?.[0]?.[0] && { color: details.colors[0][0].toLowerCase() }),
            ...(exif && { exif }),
          },
        ];
        unset.imageUrl = "";
      }
    } else if (post.imageUrl && images.some((i) => i.url === post.imageUrl)) {
      unset.imageUrl = ""; // already converted, the old field was left behind
    } else if (post.imageUrl) {
      problems.push({ _id: post._id, imageUrl: post.imageUrl, reason: "has both formats with different photos" });
    }

    // A post whose photo couldn't be converted still shows it through imageUrl
    const hasPhotos = (set.images || images).length > 0 || (post.imageUrl && !unset.imageUrl);
    const kind = hasPhotos ? "photo" : "story";
    if (post.kind !== kind) set.kind = kind;

    if (Object.keys(set).length || Object.keys(unset).length) {
      changes.push({
        before: post,
        // Only update a post that hasn't changed since it was read
        filter: { _id: post._id, imageUrl: post.imageUrl ?? null },
        update: {
          ...(Object.keys(set).length && { $set: set }),
          ...(Object.keys(unset).length && { $unset: unset }),
        },
      });
    }
  }

  const count = (test) => changes.filter(test).length;
  console.log(`Posts: ${posts.length}`);
  console.log(`Photos to move into images: ${count((c) => c.update.$set?.images)}`);
  console.log(`Posts getting a kind: ${count((c) => c.update.$set?.kind)}`);
  for (const p of problems) {
    console.log(`  Left as is, ${p.reason}: post ${p._id} (${p.imageUrl})`);
  }
  if (stoppedEarly) {
    console.log("Stopped early: the hourly Cloudinary lookup limit is nearly used up.");
    console.log("Posts handled so far are listed above. Run the script again in an hour for the rest.");
  }

  if (!changes.length) {
    console.log("Nothing to convert.");
  } else if (!apply) {
    console.log("Dry run: nothing was changed. Add --apply to convert.");
  } else {
    const file = `photo-migration-backup-${Date.now()}.json`;
    const { EJSON } = mongoose.mongo.BSON;
    writeFileSync(file, EJSON.stringify(changes.map((c) => c.before), null, 2), { flag: "wx" });
    console.log(`Backup written to ${file}`);

    let updated = 0;
    for (const { filter, update } of changes) {
      const result = await collection.updateOne(filter, update);
      updated += result.modifiedCount;
    }
    const skipped = changes.length - updated;
    console.log(`Converted ${updated} posts.${skipped ? ` ${skipped} changed meanwhile and were skipped; run again.` : ""}`);
  }
} catch (e) {
  console.error("Migration failed:", e.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
