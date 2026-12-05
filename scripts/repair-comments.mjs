// Repairs comment data left behind by earlier versions of the app:
//   - IDs on posts that point to comments which no longer exist
//   - comments missing from their post's list
//   - comments whose post has been deleted
//
// Dry run (changes nothing):
//   node --env-file=.env.local scripts/repair-comments.mjs
// Apply, after writing a backup file to the current folder:
//   node --env-file=.env.local scripts/repair-comments.mjs --apply
// For another database, set MONGODB_URI yourself and leave out --env-file.

import { writeFileSync } from "node:fs";
import mongoose from "mongoose";

const apply = process.argv.includes("--apply");
const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not set.");
  process.exit(1);
}

try {
  await mongoose.connect(uri);
  const { db, host, name } = mongoose.connection;
  console.log(`Database "${name}" on ${host}`);

  // Posts are read first, so a comment added meanwhile can't look stale
  const posts = await db
    .collection("posts")
    .find({}, { projection: { comments: 1 } })
    .toArray();
  const comments = await db.collection("comments").find().toArray();

  const postIds = new Set(posts.map((p) => String(p._id)));
  const postOfComment = new Map(
    comments.map((c) => [String(c._id), String(c.postId)])
  );

  const changes = [];
  for (const post of posts) {
    const id = String(post._id);
    const listed = post.comments || [];
    const stale = listed.filter((c) => postOfComment.get(String(c)) !== id);
    const have = new Set(listed.map(String));
    const missing = comments
      .filter((c) => String(c.postId) === id && !have.has(String(c._id)))
      .map((c) => c._id);
    if (stale.length || missing.length) {
      changes.push({ _id: post._id, comments: listed, stale, missing });
    }
  }

  let orphans = comments.filter((c) => !postIds.has(String(c.postId)));
  // Check again, in case a post was created between the two reads
  const found = await db
    .collection("posts")
    .find({ _id: { $in: orphans.map((c) => c.postId) } })
    .project({ _id: 1 })
    .toArray();
  const exists = new Set(found.map((p) => String(p._id)));
  orphans = orphans.filter((c) => !exists.has(String(c.postId)));

  const total = (key) => changes.reduce((n, c) => n + c[key].length, 0);
  console.log(`Posts: ${posts.length}, comments: ${comments.length}`);
  console.log(`Leftover IDs on posts: ${total("stale")}`);
  console.log(`Comments missing from their post: ${total("missing")}`);
  console.log(`Comments whose post is gone: ${orphans.length}`);

  if (!changes.length && !orphans.length) {
    console.log("Nothing to repair.");
  } else if (!apply) {
    console.log("Dry run: nothing was changed. Add --apply to repair.");
  } else {
    const file = `comment-repair-backup-${Date.now()}.json`;
    const { EJSON } = mongoose.mongo.BSON;
    writeFileSync(
      file,
      EJSON.stringify(
        {
          deletedComments: orphans,
          postsBefore: changes.map(({ _id, comments }) => ({ _id, comments })),
        },
        null,
        2
      ),
      { flag: "wx" }
    );
    console.log(`Backup written to ${file}`);

    const collection = db.collection("posts");
    for (const { _id, stale, missing } of changes) {
      if (stale.length) {
        await collection.updateOne({ _id }, { $pull: { comments: { $in: stale } } });
      }
      if (missing.length) {
        await collection.updateOne({ _id }, { $addToSet: { comments: { $each: missing } } });
      }
    }
    if (orphans.length) {
      await db
        .collection("comments")
        .deleteMany({ _id: { $in: orphans.map((c) => c._id) } });
    }
    console.log("Repair complete.");
  }
} catch (e) {
  console.error("Repair failed:", e.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
