import { isValidId } from "./apiAuth";

const MAX_LIMIT = 20;

/**
 * Reads the paging part of a request for posts: `limit`, and the
 * `before`/`beforeId` cursor (the date and id of the last post the client
 * has). Pages are "posts older than this", so posts added or deleted while
 * scrolling don't shift the pages.
 *
 * Returns { limit, filter }, or null if the cursor is invalid. Sort the
 * query by { createdAt: -1, _id: -1 } and fetch limit + 1 posts: the extra
 * one shows whether another page exists.
 * @param {URLSearchParams} searchParams
 */
export function pageQuery(searchParams, defaultLimit = 5) {
  const limit = Math.min(
    Math.max(parseInt(searchParams.get("limit")) || defaultLimit, 1),
    MAX_LIMIT
  );
  const before = searchParams.get("before");
  const beforeId = searchParams.get("beforeId");
  if (before === null && beforeId === null) return { limit, filter: {} };

  const date = new Date(before ?? "");
  if (Number.isNaN(date.getTime()) || !isValidId(beforeId)) return null;
  return {
    limit,
    // _id breaks ties between posts created at the same instant
    filter: {
      $or: [
        { createdAt: { $lt: date } },
        { createdAt: date, _id: { $lt: beforeId } },
      ],
    },
  };
}
