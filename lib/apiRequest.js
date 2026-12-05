import { signOut } from "next-auth/react";

// Client-side fetch wrapper. Resolves with the JSON body on success and
// otherwise throws an Error with a message that can be shown to the user.
export default async function apiRequest(url, options, fallback) {
  let res;
  try {
    res = await fetch(url, options);
  } catch {
    throw new Error(`${fallback} Check your connection and try again.`);
  }

  const body = await res.json().catch(() => null);
  if (res.ok) return body;

  let message = fallback;
  if (res.status === 401) {
    // The session is no longer valid, same handling as the feed
    signOut({ callbackUrl: "/login" });
    message = "Your session has expired. Please log in again.";
  } else if (res.status === 403) {
    message = "You don't have permission to do that.";
  } else if ([400, 409, 429].includes(res.status) && body?.message) {
    message = body.message;
  }

  const error = new Error(message);
  error.status = res.status;
  throw error;
}
