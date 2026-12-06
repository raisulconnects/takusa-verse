// Stand-in clips for the landing page, free Pexels videos under the Pexels
// licence. Files load from Pexels' own servers, only when a clip plays.
// Posters are single frames saved in public/landing.

export type StandInClip = {
  author: string;
  alt: string;
  src: string;
  poster: string;
  /** Pexels page, for the credit */
  page: string;
};

const file = (id: number, name: string) => `https://videos.pexels.com/video-files/${id}/${name}.mp4`;

export const CLIPS = {
  rain: {
    author: "Christian Lie",
    alt: "Rain running down a window, a city street lit up at night behind it",
    src: file(19967985, "19967985-sd_540_960_30fps"),
    poster: "/landing/clip-rain.jpg",
    page: "https://www.pexels.com/video/raindrops-on-window-19967985/",
  },
  waves: {
    author: "Jason Chen",
    alt: "Waves breaking slowly on a pebble beach below a green headland",
    src: file(5404543, "5404543-sd_960_540_24fps"),
    poster: "/landing/clip-waves.jpg",
    page: "https://www.pexels.com/video/slow-motion-video-of-waves-crashing-on-the-seashore-5404543/",
  },
  traffic: {
    author: "PNW Production",
    alt: "A red traffic light and glowing lanterns on a street corner at night",
    src: file(7062415, "7062415-hd_1280_720_24fps"),
    poster: "/landing/clip-traffic.jpg",
    page: "https://www.pexels.com/video/traffic-signs-at-night-7062415/",
  },
} satisfies Record<string, StandInClip>;

export const CLIP_CREDITS = [...new Set(Object.values(CLIPS).map((c) => c.author))];
