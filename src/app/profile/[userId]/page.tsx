import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProfileView } from "@/components/profile/profile-view";

// Not for search results: profiles are for members only
export const metadata: Metadata = {
  title: "Profile",
  robots: { index: false, follow: false },
};

// Another member's profile. Your own id shows your own profile here too.
export default async function MemberProfilePage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  if (!/^[a-f\d]{24}$/i.test(userId)) notFound();
  return (
    <Suspense>
      <ProfileView userId={userId} />
    </Suspense>
  );
}
