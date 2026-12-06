"use client";

import { useState, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

// An <img> that "develops" when it has loaded: it comes up out of
// overexposure like a print in the developer tray (see .develop in
// globals.css). Until then its box shows `tone`, the photo's main colour.
// The image is never hidden, so it still shows without JS or if the effect
// never runs.
export function DevelopImage({
  className,
  tone,
  onLoad,
  alt,
  ...props
}: ComponentProps<"img"> & { tone?: string }) {
  const [loaded, setLoaded] = useState(false);

  return (
    // eslint-disable-next-line @next/next/no-img-element -- remote stand-ins and Cloudinary URLs at fixed sizes
    <img
      {...props}
      alt={alt}
      loading={props.loading ?? "lazy"}
      decoding="async"
      // Cached images can finish before React attaches onLoad
      ref={(img) => {
        if (img?.complete && img.naturalWidth && !loaded) setLoaded(true);
      }}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      style={{ backgroundColor: tone, ...props.style }}
      className={cn(loaded && "develop", className)}
    />
  );
}
