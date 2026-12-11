"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { Camera, Trash2, X } from "lucide-react";
import Modal from "@/app/Components/Modal";
import ErrorNotice from "@/app/Components/ErrorNotice";
import { Avatar } from "@/components/ui/avatar";
import apiRequest from "@/../lib/apiRequest";
import { BIO_MAX, IMAGE_BYTES_MAX } from "@/../lib/limits";
import { cn } from "@/lib/utils";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight";
const quietButton = cn(
  "inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:text-silver dark:hover:bg-white/[0.06]",
  focusRing,
);

type Upload = { publicId: string; version: number; format: string; signature: string };

// Uploads the picture straight to Cloudinary, into the user's own folder,
// with parameters our server signed. Returns what the server needs to check it.
async function uploadPicture(file: File): Promise<Upload> {
  const signed: { uploadUrl: string; params: Record<string, string | number> } = await apiRequest(
    "/api/uploads/sign",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "image" }) },
    "The picture couldn't be uploaded.",
  );
  const form = new FormData();
  form.append("file", file);
  for (const [key, value] of Object.entries(signed.params)) form.append(key, String(value));

  let res: Response, data: { public_id?: string; version?: number; format?: string; signature?: string; error?: { message?: string } };
  try {
    res = await fetch(signed.uploadUrl, { method: "POST", body: form });
    data = await res.json();
  } catch {
    throw new Error("The picture couldn't be uploaded. Check your connection and try again.");
  }
  if (!res.ok || !data.public_id) {
    throw new Error(data?.error?.message || "The picture couldn't be uploaded.");
  }
  return { publicId: data.public_id, version: data.version!, format: data.format!, signature: data.signature! };
}

export type EditableProfile = { id: string; name: string; bio: string; avatar: string | null };

// Change your picture and bio. The picture is cropped to a square around
// your face when it's shown.
export function EditProfile({
  profile,
  onClose,
  onSaved,
}: {
  profile: EditableProfile;
  onClose: () => void;
  onSaved: (saved: { bio: string; avatar: string | null }) => void;
}) {
  const { update } = useSession();
  const [bio, setBio] = useState(profile.bio);
  // A new file, "removed", or neither (keep the current picture)
  const [file, setFile] = useState<File | null>(null);
  const [removed, setRemoved] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const bioId = useId();
  const titleId = useId();

  // A local preview of the chosen file, released when it changes
  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const shown = removed ? null : preview || profile.avatar;
  const bioChanged = bio.trim() !== profile.bio;
  const pictureChanged = !!file || (removed && !!profile.avatar);

  const choose = (picked: File | undefined) => {
    setError("");
    if (!picked) return;
    if (!picked.type.startsWith("image/")) return setError("That isn't a photo. Choose a JPG, PNG, WebP or HEIC file.");
    if (picked.size > IMAGE_BYTES_MAX) {
      return setError(`That photo is over ${IMAGE_BYTES_MAX / 1024 / 1024} MB. Choose a smaller one.`);
    }
    setFile(picked);
    setRemoved(false);
  };

  const save = async () => {
    if (!bioChanged && !pictureChanged) return onClose();
    setSaving(true);
    setError("");
    try {
      const body: { bio?: string; avatar?: Upload | null } = {};
      if (bioChanged) body.bio = bio;
      if (file) body.avatar = await uploadPicture(file);
      else if (removed) body.avatar = null;

      const saved: { bio: string; avatar: string | null } = await apiRequest(
        "/api/users/me",
        { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
        "Your profile couldn't be saved.",
      );
      // The navbar picture comes from the session
      if (pictureChanged) await update();
      onSaved(saved);
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  };

  return (
    <Modal onClose={saving ? () => {} : onClose} closeOnBackdrop={!saving} aria-labelledby={titleId} className="bg-black/50">
      <div className="w-full max-w-md rounded-lg border border-[#e4dbcd] bg-[#fdfbf7] p-5 shadow-xl sm:p-6 dark:border-white/10 dark:bg-tray">
        <div className="mb-5 flex items-center justify-between">
          <h2 id={titleId} className="display text-3xl text-slate-900 dark:text-silver">
            Edit profile
          </h2>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close" className={cn(quietButton, "px-2")}>
            <X aria-hidden className="size-5" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          <Avatar name={profile.name} src={shown} colorKey={profile.id} px={192} className="size-20 text-2xl" />
          <div className="flex flex-wrap gap-1">
            <button type="button" onClick={() => fileInput.current?.click()} disabled={saving} className={quietButton}>
              <Camera aria-hidden className="size-4" />
              {shown ? "Change picture" : "Add a picture"}
            </button>
            {shown && (
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setRemoved(true);
                  setError("");
                }}
                disabled={saving}
                className={cn(quietButton, "text-safelight dark:text-rose-300")}
              >
                <Trash2 aria-hidden className="size-4" />
                Remove
              </button>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                choose(e.target.files?.[0]);
                e.target.value = ""; // the same file can be chosen again
              }}
            />
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-fog">Shown as a square, centred on your face.</p>

        <label htmlFor={bioId} className="mt-5 block text-sm font-medium text-slate-800 dark:text-silver">
          Bio
        </label>
        <textarea
          id={bioId}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={BIO_MAX}
          rows={3}
          placeholder="A line or two about you and what you shoot"
          disabled={saving}
          className="mt-1.5 w-full resize-none rounded-md border border-[#dcd2c2] bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-500 focus:border-safelight focus:outline-none dark:border-white/20 dark:bg-umber dark:text-silver dark:placeholder:text-fog"
        />
        <p className="film-edge mt-1 text-right text-xs text-slate-500 dark:text-fog" aria-live="polite">
          {bio.length}/{BIO_MAX}
        </p>

        <ErrorNotice message={error} className="mt-3" />

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className={quietButton}>
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className={cn(
              "rounded-md bg-safelight px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600 disabled:opacity-60",
              focusRing,
            )}
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
