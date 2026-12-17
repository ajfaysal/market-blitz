/** @type {import('next').NextConfig} */

// Two build flavours from one codebase:
// - default: server build (`npm run build`) — keeps /api/markets and
//   /api/er-status route handlers for server deployments (Vercel).
// - NEXT_PUBLIC_STATIC_EXPORT=1 (`npm run build:pages`): static export
//   for GitHub Pages under /market-blitz. The build script moves
//   app/api aside for this flavour; the client fetches CoinGecko and
//   the devnet RPCs directly (lib/markets-client.ts, lib/er.ts).
const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";

const nextConfig = {
  reactStrictMode: true,
  ...(isStaticExport
    ? {
        output: "export",
        basePath: "/market-blitz",
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {}),
  webpack: (config, { webpack }) => {
    // @solana/web3.js in the browser: provide Buffer/process globals
    // and stub Node-only modules it optionally references.
    config.resolve.fallback = {
      ...config.resolve.fallback,
      crypto: false,
      stream: false,
      fs: false,
      net: false,
      tls: false,
      zlib: false,
    };
    config.plugins.push(
      new webpack.ProvidePlugin({
        Buffer: ["buffer", "Buffer"],
        process: "process/browser",
      }),
    );
    return config;
  },
};

export default nextConfig;
