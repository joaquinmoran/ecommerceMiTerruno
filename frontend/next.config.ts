import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

const PROD_API_URL = "https://ecommercemiterruno.onrender.com/api/v1";

const nextConfig: NextConfig = {
  // Inyectar la URL del backend según el entorno
  env: {
    NEXT_PUBLIC_API_URL: isDev
      ? "http://localhost:3000/api/v1"
      : PROD_API_URL,
  },

  // Allow HMR WebSocket from local network IP (Next.js 16 blocks cross-origin dev requests by default)
  allowedDevOrigins: ["192.168.1.6"],

  images: {
    // Las imágenes de producto las carga el admin con URLs arbitrarias —
    // permitir cualquier host https evita crashes de next/image por host no configurado
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },

  // En desarrollo, el frontend proxea /api/v1/* al backend local para evitar CORS.
  // En producción NO se aplica: el cliente usa NEXT_PUBLIC_API_URL directamente.
  async rewrites() {
    if (!isDev) return [];
    return [
      {
        source: "/api/v1/:path*",
        destination: "http://localhost:3000/api/v1/:path*",
      },
    ];
  },
};

export default nextConfig;