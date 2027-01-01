import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    serverActions: {
      // the form only contains a few short lines
      bodySizeLimit: '32kb',
    },
  },
};

export default config;
