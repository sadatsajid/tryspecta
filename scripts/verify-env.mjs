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

function readEnv() {
  const merged = {};

  for (const relativePath of envFiles) {
    Object.assign(merged, loadEnvFile(path.join(rootDir, relativePath)));
  }

  return { ...merged, ...process.env };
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

const env = readEnv();
const missing = [];
const warnings = [];

const usesNextAuth =
  fileExists('apps/web/app/api/auth/[...nextauth]/route.ts') ||
  codebaseMentions(['NEXTAUTH_SECRET', 'AUTH_SECRET', 'next-auth', 'NextAuth']);

if (usesNextAuth && !(env.NEXTAUTH_SECRET || env.AUTH_SECRET)) {
  missing.push({
    keys: ['NEXTAUTH_SECRET', 'AUTH_SECRET'],
    reason:
      'NextAuth/Auth.js is wired in the web app, so production `next build` will fail without a stable auth secret.',
  });
}

if (!env.API_BASE_URL) {
  warnings.push(
    'API_BASE_URL is unset; server-side web requests will default to http://localhost:3001.',
  );
}

if (!env.INTERNAL_API_JWT_SECRET) {
  warnings.push(
    'INTERNAL_API_JWT_SECRET is unset; web and api will rely on the shared dev fallback instead of an explicit secret.',
  );
}

if (fileExists('apps/web/app/api/me/route.ts') && !env.DEV_INTERNAL_ME_USER_ID) {
  warnings.push(
    'DEV_INTERNAL_ME_USER_ID is unset; `/api/me` will return 401 locally unless a real session flow is wired.',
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
