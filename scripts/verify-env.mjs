#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(scriptDir, '..');

const envFiles = [
  '.env',
  '.env.local',
  'apps/web/.env',
  'apps/web/.env.local',
  'apps/api/.env',
  'apps/api/.env.local',
];
const rootEnvFiles = ['.env', '.env.local'];
const webEnvFiles = ['apps/web/.env', 'apps/web/.env.local'];

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  const content = fs.readFileSync(filePath, 'utf8');
  const values = {};

  for (const rawLine of content.split(/\r?\n/u)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const exportLine = line.startsWith('export ') ? line.slice(7).trim() : line;
    const equalsIndex = exportLine.indexOf('=');
    if (equalsIndex === -1) {
      continue;
    }

    const key = exportLine.slice(0, equalsIndex).trim();
    let value = exportLine.slice(equalsIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!Object.prototype.hasOwnProperty.call(values, key)) {
      values[key] = value;
    }
  }

  return values;
}

function readEnv(relativePaths) {
  const merged = {};

  for (const relativePath of relativePaths) {
    Object.assign(merged, loadEnvFile(path.join(rootDir, relativePath)));
  }

  return merged;
}

function fileExists(relativePath) {
  return fs.existsSync(path.join(rootDir, relativePath));
}

function codebaseMentions(patterns) {
  const directories = ['apps/web', 'apps/api', 'packages/types', 'packages/validators'];
  const allowedExtensions = new Set([
    '.ts',
    '.tsx',
    '.js',
    '.jsx',
    '.mjs',
    '.cjs',
    '.json',
    '.md',
  ]);

  const queue = directories.map((directory) => path.join(rootDir, directory));

  while (queue.length > 0) {
    const currentPath = queue.pop();
    const stat = fs.statSync(currentPath, { throwIfNoEntry: false });

    if (!stat) {
      continue;
    }

    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(currentPath, { withFileTypes: true })) {
        if (
          entry.name === 'node_modules' ||
          entry.name === '.next' ||
          entry.name === 'dist' ||
          entry.name === '.turbo'
        ) {
          continue;
        }

        queue.push(path.join(currentPath, entry.name));
      }
      continue;
    }

    if (!allowedExtensions.has(path.extname(currentPath))) {
      continue;
    }

    const content = fs.readFileSync(currentPath, 'utf8');
    if (patterns.some((pattern) => content.includes(pattern))) {
      return true;
    }
  }

  return false;
}

const allFileEnv = readEnv(envFiles);
const rootFileEnv = readEnv(rootEnvFiles);
const webFileEnv = readEnv(webEnvFiles);
const env = { ...allFileEnv, ...process.env };
const webRuntimeEnv = { ...webFileEnv, ...process.env };
const missing = [];
const warnings = [];

const usesNextAuth =
  fileExists('apps/web/app/api/auth/[...nextauth]/route.ts') ||
  codebaseMentions(['NEXTAUTH_SECRET', 'AUTH_SECRET', 'next-auth', 'NextAuth']);

const hasWebAuthSecret = Boolean(
  webRuntimeEnv.NEXTAUTH_SECRET || webRuntimeEnv.AUTH_SECRET,
);
const hasRootOnlyAuthSecret = Boolean(
  !hasWebAuthSecret && (rootFileEnv.NEXTAUTH_SECRET || rootFileEnv.AUTH_SECRET),
);

if (usesNextAuth && !hasWebAuthSecret) {
  const reason = hasRootOnlyAuthSecret
    ? 'NextAuth/Auth.js is wired in the web app, but the secret is only in root `.env`. `next build` for `apps/web` does not automatically read root `.env`.'
    : 'NextAuth/Auth.js is wired in the web app, so production `next build` will fail without a stable auth secret visible to `apps/web`.';

  missing.push({
    keys: ['NEXTAUTH_SECRET', 'AUTH_SECRET'],
    reason,
  });
}

if (!webRuntimeEnv.API_BASE_URL) {
  warnings.push(
    'API_BASE_URL is unset in `apps/web` runtime scope; server-side web requests will default to http://localhost:3001.',
  );
}

if (!webRuntimeEnv.INTERNAL_API_JWT_SECRET) {
  warnings.push(
    'INTERNAL_API_JWT_SECRET is unset in `apps/web` runtime scope; web and api will rely on the shared dev fallback instead of an explicit secret.',
  );
}

if (
  fileExists('apps/web/app/api/me/route.ts') &&
  !webRuntimeEnv.DEV_INTERNAL_ME_USER_ID
) {
  warnings.push(
    'DEV_INTERNAL_ME_USER_ID is unset in `apps/web` runtime scope; `/api/me` will return 401 locally unless a real session flow is wired.',
  );
}

if (!env.DATABASE_URL) {
  warnings.push(
    'DATABASE_URL is unset; the api will fall back to the local Postgres default during development.',
  );
}

if (missing.length > 0) {
  console.error('[verify:env] Missing required environment variables for local verification.');
  console.error('');

  for (const entry of missing) {
    console.error(`- ${entry.keys.join(' or ')}: ${entry.reason}`);
  }

  console.error('');
  console.error('Checked these env files when present:');
  for (const relativePath of envFiles) {
    console.error(`- ${relativePath}`);
  }
  console.error('');
  console.error('Start from `.env.example` and fill in the required values before pushing.');
  console.error(
    'For web auth, set the secret in `apps/web/.env.local` (or export it in your shell) so `next build` can read it.',
  );
  process.exit(1);
}

console.log('[verify:env] Environment preflight passed.');

if (warnings.length > 0) {
  console.log('');
  console.log('[verify:env] Advisory warnings:');
  for (const warning of warnings) {
    console.log(`- ${warning}`);
  }
}
