"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import timeAgo from "../../../lib/timeAgo";
import AdminName from "./AdminName";
import ErrorNotice from "./ErrorNotice";
import apiRequest from "../../../lib/apiRequest";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

const quiet =
  "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight";

// One comment, set like a letter to the editor: the name and when, printed
// along the edge, then the text. Its writer or an admin can delete it,
// confirming once.
export default function Comment({ comment, commentsUpdater }) {
  const time = timeAgo(comment.createdAt);
  const router = useRouter();
  const { data: session } = useSession();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const confirmTimer = useRef(null);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    return () => {
      if (confirmTimer.current) clearTimeout(confirmTimer.current);
    };
  }, []);

  const handleDeleteComment = async (id) => {
    setDeleteError("");
    try {
      await apiRequest(`/api/comments/${id}`, { method: "DELETE" }, "The comment couldn't be deleted.");
    } catch (e) {
      // 404 means it is already gone
      if (e.status !== 404) return setDeleteError(e.message);
    }

    router.refresh();
    commentsUpdater();
  };

  const handleDeleteClick = (id) => {
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      confirmTimer.current = setTimeout(() => setConfirmingDelete(false), 4000);
      return;
    }
    if (confirmTimer.current) clearTimeout(confirmTimer.current);
    setConfirmingDelete(false);
    handleDeleteComment(id);
  };

  const commenterName = comment?.userId?.name || "User";
  const profileHref = comment?.userId?._id ? `/profile/${comment.userId._id}` : null;

  const isOwnerOrAdmin =
    session?.user?.role === "admin" || session?.user?.id == comment?.userId?._id;

  const name = (
    <AdminName
      role={comment?.userId?.role}
      name={commenterName}
      className="text-sm font-semibold text-slate-900 dark:text-silver"
    />
  );

  return (
    <div className="flex gap-3.5 py-5">
      <Avatar
        name={commenterName}
        src={comment?.userId?.avatar?.url}
        colorKey={comment?.userId?._id}
        px={64}
        className="mt-0.5 size-8 shrink-0 text-[11px]"
      />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          {profileHref ? (
            <Link href={profileHref} className={`${quiet} hover:underline hover:underline-offset-4`}>
              {name}
            </Link>
          ) : (
            name
          )}
          <span aria-hidden className="text-slate-400 dark:text-fog/70">·</span>
          <time dateTime={comment.createdAt} className="film-edge text-xs text-slate-500 dark:text-fog">
            {time}
          </time>

          {isOwnerOrAdmin && (
            <button
              type="button"
              onClick={() => handleDeleteClick(comment._id)}
              aria-label={confirmingDelete ? "Confirm: delete this comment" : "Delete comment"}
              className={`${quiet} film-edge ml-auto text-xs transition-colors ${
                confirmingDelete
                  ? "font-semibold text-safelight"
                  : "text-slate-400 hover:text-safelight dark:text-fog/80 dark:hover:text-safelight"
              }`}
            >
              {confirmingDelete ? "Delete? Click again" : "Delete"}
            </button>
          )}
        </div>
        <p className="mt-1.5 whitespace-pre-line break-words leading-relaxed text-slate-700 dark:text-slate-300">
          {comment.comment}
        </p>
        <ErrorNotice message={deleteError} className="mt-2" />
      </div>
    </div>
  );
}
