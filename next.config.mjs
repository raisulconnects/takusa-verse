/** @type {import('next').NextConfig} */
const nextConfig = {
  // The feed moved from /public-feed to /explore; old links still work
  async redirects() {
    return [
      { source: "/public-feed", destination: "/explore", permanent: true },
      { source: "/public-feed/:postId", destination: "/explore/:postId", permanent: true },
    ];
  },
  images: {
    // 75 is the default; 85 keeps a single photo in the feed crisp
    qualities: [75, 85],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**", // ✅ allow any hostname
        port: "",
        pathname: "/**", // ✅ allow any path
      },
    ],
  },
};

export default nextConfig;
