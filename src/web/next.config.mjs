import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [],
  webpack: (config) => {
    config.resolve.alias['@/shared'] = path.resolve(__dirname, '../shared');
    config.resolve.alias['@/doc-engine'] = path.resolve(__dirname, '../doc-engine');
    config.resolve.alias['@/web'] = __dirname;
    return config;
  },
};

export default nextConfig;