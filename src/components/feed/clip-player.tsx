"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from "react";
import { useReducedMotion } from "motion/react";
import { Pause, Play, VolumeX } from "lucide-react";
import { Video, VideoPlayer } from "@videojs/react/video";
import { VideoSkin } from "@/components/videojs/video/skin";
import { FeedVideoSkin } from "@/components/videojs/video/feed-skin";
import { cn } from "@/lib/utils";

// Fired when a clip starts playing with sound, so the others go quiet
const SOUND_EVENT = "clip-player:sound";

// The whole clip shows, letterboxed, whatever its shape
const contain = { "--media-object-fit": "contain" } as CSSProperties;

// The volume someone sets is kept for every clip, and across visits
const VOLUME_KEY = "takusa_volume";
const VOLUME_EVENT = "clip-player:volume";

const savedVolume = () => {
  try {
    const value = Number(localStorage.getItem(VOLUME_KEY));
    return value > 0 && value <= 1 ? value : null;
  } catch {
    return null; // storage blocked: every clip starts at full volume
  }
};

// Starts the clip at the remembered volume, saves any new level, and keeps
// the other clips on the page at the same level. Muting isn't a level: a
// muted preview leaves the saved volume alone.
function useRememberedVolume(videoRef: RefObject<HTMLVideoElement | null>) {
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const start = savedVolume();
    if (start !== null) video.volume = start;

    const onVolume = () => {
      if (video.muted || video.volume === 0) return;
      const level = Math.round(video.volume * 100) / 100;
      if (savedVolume() === level) return; // nothing new, or set by another clip
      try {
        localStorage.setItem(VOLUME_KEY, String(level));
      } catch {
        // storage blocked: the level still applies to the clips on this page
      }
      window.dispatchEvent(new CustomEvent(VOLUME_EVENT, { detail: level }));
    };
    const onOtherClip = (e: Event) => {
      const level = (e as CustomEvent<number>).detail;
      if (Math.abs(video.volume - level) > 0.005) video.volume = level;
    };

    video.addEventListener("volumechange", onVolume);
    window.addEventListener(VOLUME_EVENT, onOtherClip);
    return () => {
      video.removeEventListener("volumechange", onVolume);
      window.removeEventListener(VOLUME_EVENT, onOtherClip);
    };
  }, [videoRef]);
}

type ClipPlayerProps = {
  src: string;
  poster?: string;
  /** What the clip shows, read out by screen readers */
  label: string;
  /** "feed": plays muted in view, a click turns the sound on. "full": every control. */
  variant: "feed" | "full";
};

// A clip, played with Video.js in the Darkroom look
export default function ClipPlayer({ src, poster, label, variant }: ClipPlayerProps) {
  return (
    // No title: the caption is right under the clip, and <Video> carries the label
    <VideoPlayer poster={poster}>
      {variant === "full" ? (
        <FullClip src={src} label={label} />
      ) : (
        <FeedClip src={src} label={label} />
      )}
    </VideoPlayer>
  );
}

// On a post's page: every control
function FullClip({ src, label }: { src: string; label: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useRememberedVolume(videoRef);
  return (
    <VideoSkin className="aspect-video w-full" style={contain}>
      <Video ref={videoRef} src={src} preload="metadata" playsInline aria-label={label} />
    </VideoSkin>
  );
}

// In the feed: plays muted while mostly on screen (never with reduced
// motion). A click anywhere outside the control bar turns the sound on, and
// the next one pauses. Only one clip plays with sound at a time, and a clip
// with sound stops when it leaves the screen.
function FeedClip({ src, label }: { src: string; label: string }) {
  const id = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  useRememberedVolume(videoRef);
  const [inView, setInView] = useState(false); // mostly on screen
  const [visible, setVisible] = useState(false); // any part on screen
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  // True while the person is playing the clip with sound; scrolling doesn't
  // start or stop the preview then
  const [userStarted, setUserStarted] = useState(false);
  const userStartedRef = useRef(false);
  // True after the person paused it: no preview until it leaves the screen
  const [held, setHeld] = useState(false);

  const setStarted = (value: boolean) => {
    userStartedRef.current = value;
    setUserStarted(value);
  };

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

  // The muted preview
  const wantsPreview = !reduce && visible && inView;
  useEffect(() => {
    const video = videoRef.current;
    if (!video || userStarted) return;
    if (!wantsPreview) {
      setHeld(false);
      video.pause();
      return;
    }
    // A click may have landed since this render; never mute over it
    if (held || userStartedRef.current) return;
    video.muted = true;
    // Muted autoplay is allowed; if it still fails, the poster stays
    video.play().catch(() => {});
  }, [wantsPreview, userStarted, held]);

  // A clip playing with sound stops once it leaves the screen
  useEffect(() => {
    const video = videoRef.current;
    if (video && userStarted && !visible) {
      video.pause();
      video.muted = true;
      setStarted(false);
    }
  }, [visible, userStarted]);

  // Only one clip plays with sound at a time
  useEffect(() => {
    const onOtherSound = (e: Event) => {
      const video = videoRef.current;
      if ((e as CustomEvent<string>).detail === id || !video || !userStartedRef.current) return;
      video.pause();
      video.muted = true;
      setStarted(false);
    };
    window.addEventListener(SOUND_EVENT, onOtherSound);
    return () => window.removeEventListener(SOUND_EVENT, onOtherSound);
  }, [id]);

  // Follow the video itself, whatever changed it (our clicks, the player's
  // own mute button, keyboard shortcuts)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onVolume = () => {
      setIsMuted(video.muted);
      // The player's mute button: unmuting counts as playing with sound, and
      // muting turns it back into a preview, so a click brings the sound back
      if (!video.muted && !userStartedRef.current) {
        setStarted(true);
        window.dispatchEvent(new CustomEvent(SOUND_EVENT, { detail: id }));
      } else if (video.muted && userStartedRef.current) {
        setStarted(false);
      }
    };
    const onEnded = () => setStarted(false);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("volumechange", onVolume);
    video.addEventListener("ended", onEnded);
    return () => {
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("volumechange", onVolume);
      video.removeEventListener("ended", onEnded);
    };
  }, [id]);

  // First click: sound on and play. Next click: pause.
  const toggle = async () => {
    const video = videoRef.current;
    if (!video) return;
    if (!userStartedRef.current || video.paused) {
      setStarted(true);
      setHeld(false);
      window.dispatchEvent(new CustomEvent(SOUND_EVENT, { detail: id }));
      video.muted = false;
      try {
        await video.play();
      } catch {
        // Sound refused by the browser: back to the muted preview
        video.muted = true;
        setStarted(false);
      }
    } else {
      video.pause();
      setStarted(false);
      setHeld(true);
    }
  };

  // Clicks inside the control bar belong to its own buttons and sliders.
  // The volume slider pops up outside the bar (and may sit outside this
  // element in the page), so only clicks on the clip itself count.
  const onClipClick = (e: MouseEvent) => {
    const target = e.target as Element;
    if (!e.currentTarget.contains(target)) return;
    if (target.closest("[data-clip-controls], [popover], [role='slider']")) return;
    void toggle();
  };

  const withSound = userStarted && isPlaying;

  return (
    <div ref={wrapRef} onClick={onClipClick}>
      <FeedVideoSkin
        className="aspect-video w-full"
        style={contain}
        lead={
          <button
            type="button"
            onClick={() => void toggle()}
            aria-label={withSound ? `Pause: ${label}` : `Play with sound: ${label}`}
            className="grid size-8 shrink-0 place-items-center rounded-md bg-safelight text-white transition-colors hover:bg-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-silver"
          >
            {withSound ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="ml-0.5 size-4" />}
          </button>
        }
        overlay={
          // While the preview plays muted: a quiet hint that a click brings sound
          isPlaying && isMuted ? (
            <span
              aria-hidden
              className={cn(
                "pointer-events-none absolute top-2 right-2 z-20 grid size-8 place-items-center rounded-md",
                "bg-[#100c0a]/70 text-silver",
              )}
            >
              <VolumeX className="size-4" />
            </span>
          ) : null
        }
      >
        <Video ref={videoRef} src={src} preload="none" muted playsInline loop aria-label={label} />
      </FeedVideoSkin>
    </div>
  );
}
