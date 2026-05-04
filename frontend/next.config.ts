import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {loadEnvConfig} from '@next/env';
import type {NextConfig} from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const configDir = path.dirname(fileURLToPath(import.meta.url));

/**
 * Root `.env` lives next to `backend/` and `frontend/`. Next's default is to load
 * only from `frontend/`, and Turbopack can miss a parent `envDir` alone — so we
 * load the repo `.env` into `process.env` before the rest of the config runs.
 */
function resolveRepoRoot(): string {
  const fromConfig = path.resolve(configDir, '..');
  const parentOfCwd = path.resolve(process.cwd(), '..');
  const cwd = process.cwd();
  for (const dir of [fromConfig, parentOfCwd, cwd]) {
    if (fs.existsSync(path.join(dir, '.env'))) return dir;
  }
  return fromConfig;
}

const repoRoot = resolveRepoRoot();
loadEnvConfig(repoRoot);

const withNextIntl = createNextIntlPlugin('./src/lib/i18n/request.ts');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ['lucide-react', 'recharts']
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**'
      }
    ]
  }
};

export default withNextIntl(nextConfig);
