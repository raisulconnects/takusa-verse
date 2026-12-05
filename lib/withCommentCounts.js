import Comment from "../models/Comment";

// Adds commentCount to lean posts, counted from the comments themselves.
// The id list stored on older posts can include deleted comments.
export default async function withCommentCounts(posts) {
  const counts = await Comment.aggregate([
    { $match: { postId: { $in: posts.map((post) => post._id) } } },
    { $group: { _id: "$postId", total: { $sum: 1 } } },
  ]);
  const byPost = new Map(counts.map((c) => [String(c._id), c.total]));

  return posts.map((post) => ({
    ...post,
    commentCount: byPost.get(String(post._id)) || 0,
  }));
}
