// Small copies of photos for the profile. Cloudinary crops and resizes on
// the fly; photos stored elsewhere are used as they are.
export function cropped(url: string, width: number, height: number) {
  if (!url.includes("res.cloudinary.com/") || !url.includes("/image/upload/")) return url;
  return url.replace(
    "/image/upload/",
    `/image/upload/c_fill,g_auto,w_${width},h_${height},q_auto,f_auto/`,
  );
}

// "Dec 2026"
export const monthYear = (date: string | null | undefined) =>
  date ? new Date(date).toLocaleDateString("en", { month: "short", year: "numeric" }) : "";

// 1234 -> "1,234"
export const count = (n: number) => n.toLocaleString("en");
