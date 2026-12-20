/** @type {import('next').NextConfig} */
const r2PublicUrl = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL || process.env.R2_PUBLIC_URL || '').trim();
let extraR2Pattern = [];
if (r2PublicUrl) {
  try {
    const parsed = new URL(r2PublicUrl);
    if (parsed.hostname && !parsed.hostname.endsWith('.r2.dev')) {
      extraR2Pattern.push({
        protocol: parsed.protocol.replace(':', '') || 'https',
        hostname: parsed.hostname,
        pathname: '/**',
      });
    }
  } catch {
    // Ignore invalid URL during config build
  }
}

const nextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.r2.dev',
        pathname: '/**',
      },
      ...extraR2Pattern,
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'X-DNS-Prefetch-Control', value: 'off' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
