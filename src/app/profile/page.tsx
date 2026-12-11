"use client";

import { Suspense } from "react";
import { useSession } from "next-auth/react";
import { ProfileView } from "@/components/profile/profile-view";

// Your own profile. The member's id comes from the session.
export default function OwnProfilePage() {
  const { data } = useSession();
  const id = (data?.user as { id?: string } | undefined)?.id;
  if (!id) return <div role="status" aria-label="Loading the profile" className="min-h-[60vh]" />;
  return (
    // The tabs read the address, which needs a boundary while it loads
    <Suspense>
      <ProfileView userId={id} />
    </Suspense>
  );
}
