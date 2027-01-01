import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // the button of Next.js would cover the label in the lower corner. Errors are still shown
  devIndicators: false,
  // the rules for this project are in CLAUDE.md, and an upgrade is a decision of its own
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    serverActions: {
      // the form only contains a few short lines
      bodySizeLimit: '32kb',
    },
  },
};

export default config;
