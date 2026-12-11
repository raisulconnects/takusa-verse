"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Trash2, AlertTriangle } from "lucide-react";
import timeAgo from "../../../lib/timeAgo";
import AdminName from "./AdminName";
import ErrorNotice from "./ErrorNotice";
import apiRequest from "../../../lib/apiRequest";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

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
      await apiRequest(
        `/api/comments/${id}`,
        { method: "DELETE" },
        "The comment couldn't be deleted."
      );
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
      confirmTimer.current = setTimeout(() => setConfirmingDelete(false), 3000);
      return;
    }
    if (confirmTimer.current) clearTimeout(confirmTimer.current);
    setConfirmingDelete(false);
    handleDeleteComment(id);
  };

  const commenterName = comment?.userId?.name || "User";

  const isOwnerOrAdmin =
    session?.user?.role === "admin" || session?.user?.id == comment?.userId?._id;

  return (
    <div className="flex gap-2.5 my-2.5 group">
      {/* Avatar */}
      <Avatar name={commenterName} src={comment?.userId?.avatar?.url} colorKey={comment?.userId?._id} className="mt-0.5 size-7 text-[10px]" />

      {/* Bubble */}
      <div className="flex-1 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700 rounded-2xl px-3.5 py-2 hover:bg-white dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-all duration-200">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {comment?.userId?._id ? (
              <Link
                href={`/profile/${comment.userId._id}`}
                className="rounded-sm hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight"
              >
                <AdminName
                  role={comment.userId.role}
                  name={commenterName}
                  className="font-bold text-slate-900 dark:text-slate-100 text-xs tracking-tight"
                />
              </Link>
            ) : (
              <AdminName
                role={comment?.userId?.role}
                name={commenterName}
                className="font-bold text-slate-900 dark:text-slate-100 text-xs tracking-tight"
              />
            )}
            <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
              {time}
            </span>
          </div>

          {isOwnerOrAdmin &&
            (confirmingDelete ? (
              <button
                className="flex items-center gap-1.5 text-[10px] font-bold px-2 py-1 rounded-lg bg-rose-600 text-white shadow-md shadow-rose-500/30 hover:bg-rose-700 transition-all cursor-pointer"
                title="Click again to confirm delete"
                aria-label="Confirm delete comment"
                onClick={() => handleDeleteClick(comment._id)}
              >
                <AlertTriangle className="w-3 h-3" />
                Confirm?
              </button>
            ) : (
              <button
                className="text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-slate-700 opacity-80 group-hover:opacity-100 cursor-pointer"
                title="Delete comment"
                aria-label="Delete comment"
                onClick={() => handleDeleteClick(comment._id)}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            ))}
        </div>
        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 mt-1 leading-relaxed font-medium">
          {comment.comment}
        </p>
        <ErrorNotice message={deleteError} className="mt-2" />
      </div>
    </div>
  );
}


