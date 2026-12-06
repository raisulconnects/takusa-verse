// A post's photos, in display order, whatever format it was saved in.
// Posts from before multi-photo support keep one `imageUrl` until
// scripts/migrate-photo-posts.mjs converts them; those come back without a
// size. Remove the fallback once every database has been migrated.
export default function getPostImages(post) {
  if (post?.images?.length) return post.images;
  if (post?.imageUrl) return [{ url: post.imageUrl }];
  return [];
}
