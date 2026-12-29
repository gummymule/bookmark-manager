import type { NextConfig } from "next";

// Read at build time: changing API_URL in production needs a new deployment.
const apiUrl = (process.env.API_URL || "http://localhost:4000").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  // Proxying keeps API calls same-origin, so the visitor cookie is first-party.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }];
  },
};

export default nextConfig;
