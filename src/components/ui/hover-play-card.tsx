"use client";

// HoverPlayCard by ruixen.ui, from 21st.dev:
// https://21st.dev/@ruixen.ui/components/hover-play-card
// Adapted: motion instead of framer-motion, a plain button instead of the
// shadcn Button, autoplay-in-view on touch screens, no autoplay at all with
// reduced motion, and the Darkroom look.

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

type HoverPlayCardProps = {
  src: string;
  poster?: string;
  /** What the clip shows, read out by screen readers */
  label: string;
  className?: string;
  videoClassName?: string;
  videoStyle?: CSSProperties;
  loop?: boolean;
  /** Play muted whenever the card is on screen, on every device, not just on hover */
  autoplayInView?: boolean;
};

export default function HoverPlayCard({
  src,
  poster,
  label,
  className,
  videoClassName,
  videoStyle,
  loop = true,
  autoplayInView = false,
}: HoverPlayCardProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  const [isHovering, setIsHovering] = useState(false);
  const [inView, setInView] = useState(false);
  const [isTouch, setIsTouch] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  // True once the person pressed play: from then on the clip has sound and
  // hover or scrolling no longer starts or stops it
  const [userStarted, setUserStarted] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(hover: none)");
    const update = () => setIsTouch(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Touch screens have no hover, and some cards always play: preview while
  // the card is mostly on screen
  const watchView = isTouch || autoplayInView;
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || !watchView) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.6,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [watchView]);

  // Muted preview on hover (or in view on touch); never with reduced motion
  const wantsPreview = !reduce && (watchView ? inView : isHovering);
  useEffect(() => {
    const video = videoRef.current;
    if (!video || userStarted) return;
    if (wantsPreview) {
      video.muted = true;
      // Autoplay of muted video is allowed; if it still fails, the poster stays
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [wantsPreview, userStarted]);

  // Keep the button in step with the video itself
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      setIsPlaying(false);
      setUserStarted(false);
    };
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("ended", onEnded);
    return () => {
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("ended", onEnded);
    };
  }, []);

  const toggle = async () => {
    const video = videoRef.current;
    if (!video) return;
    // Playing muted as a preview counts as not started: a press turns sound on
    if (!userStarted || video.paused) {
      setUserStarted(true);
      video.muted = false;
      try {
        await video.play();
      } catch {
        setIsPlaying(false);
      }
    } else {
      video.pause();
    }
  };

  const withSound = userStarted && isPlaying;
  const showButton = isHovering || watchView || !isPlaying || userStarted;

  return (
    <div
      ref={wrapRef}
      className={cn("group relative overflow-hidden bg-[#100c0a]", className)}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        loop={loop}
        muted
        playsInline
        preload="none"
        aria-label={label}
        className={cn("h-full w-full object-cover", videoClassName)}
        style={videoStyle}
      />

      <AnimatePresence>
        {showButton && (
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-none absolute inset-0 flex items-end justify-end p-3"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void toggle();
              }}
              aria-label={withSound ? `Pause: ${label}` : `Play with sound: ${label}`}
              className="pointer-events-auto grid size-12 place-items-center rounded-full bg-safelight text-white shadow-[0_0_18px_2px_rgb(192_57_43/0.45)] transition-colors hover:bg-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-silver"
            >
              {withSound ? (
                <Pause className="size-5" aria-hidden />
              ) : (
                <Play className="ml-0.5 size-5" aria-hidden />
              )}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
