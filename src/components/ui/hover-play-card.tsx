"use client";

// HoverPlayCard by ruixen.ui, from 21st.dev:
// https://21st.dev/@ruixen.ui/components/hover-play-card
// Adapted: motion instead of framer-motion, a plain button instead of the
// shadcn Button, autoplay-in-view on touch screens, no autoplay at all with
// reduced motion, and the Darkroom look.

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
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
  const id = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  const [isHovering, setIsHovering] = useState(false);
  const [inView, setInView] = useState(false); // mostly on screen
  const [visible, setVisible] = useState(false); // any part on screen
  const [isTouch, setIsTouch] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  // True while the person is playing the clip with sound. Hover and scrolling
  // don't start or stop the preview then.
  const [userStarted, setUserStarted] = useState(false);
  const userStartedRef = useRef(false);
  userStartedRef.current = userStarted;
  // True after the person paused it: no preview until they move away
  const [held, setHeld] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(hover: none)");
    const update = () => setIsTouch(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.intersectionRatio >= 0.6);
        setVisible(entry.isIntersecting);
      },
      { threshold: [0, 0.6] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Touch screens have no hover, and some cards always play: they preview
  // while mostly on screen. Never with reduced motion.
  const watchView = isTouch || autoplayInView;
  const wantsPreview = !reduce && visible && (watchView ? inView : isHovering);
  useEffect(() => {
    const video = videoRef.current;
    if (!video || userStarted) return;
    if (!wantsPreview) {
      setHeld(false);
      video.pause();
      return;
    }
    // A press may have landed since this render; never mute over it
    if (held || userStartedRef.current) return;
    video.muted = true;
    // Autoplay of muted video is allowed; if it still fails, the poster stays
    video.play().catch(() => {});
  }, [wantsPreview, userStarted, held]);

  // A clip playing with sound stops once it leaves the screen
  useEffect(() => {
    const video = videoRef.current;
    if (video && userStarted && !visible) {
      video.pause();
      video.muted = true;
      setUserStarted(false);
    }
  }, [visible, userStarted]);

  // Only one clip plays with sound at a time
  useEffect(() => {
    const onOtherSound = (e: Event) => {
      const video = videoRef.current;
      if ((e as CustomEvent<string>).detail === id || !video || !userStartedRef.current) return;
      video.pause();
      video.muted = true;
      setUserStarted(false);
    };
    window.addEventListener("hover-play-card:sound", onOtherSound);
    return () => window.removeEventListener("hover-play-card:sound", onOtherSound);
  }, [id]);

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
      userStartedRef.current = true;
      setUserStarted(true);
      setHeld(false);
      window.dispatchEvent(new CustomEvent("hover-play-card:sound", { detail: id }));
      video.muted = false;
      try {
        await video.play();
      } catch {
        // Sound refused: go back to the muted preview
        video.muted = true;
        userStartedRef.current = false;
        setUserStarted(false);
      }
    } else {
      video.pause();
      userStartedRef.current = false;
      setUserStarted(false);
      setHeld(true);
    }
  };

  const withSound = userStarted && isPlaying;
  const showButton = isHovering || watchView || !isPlaying || userStarted;

  return (
    <div
      ref={wrapRef}
      className={cn("group relative cursor-pointer overflow-hidden bg-[#100c0a]", className)}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      // A click anywhere on the clip does what the button does. The button
      // stays for keyboards and screen readers, so this needs no role.
      onClick={() => void toggle()}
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
