import { config } from 'dotenv';
import { existsSync } from 'node:fs';
import { basename, resolve } from 'node:path';

/**
 * Load monorepo root `.env` then `apps/api/.env` (package wins on duplicate keys).
 * Default `dotenv/config` only reads `process.cwd()/.env`; Turbo runs the API with cwd
 * `apps/api`, so variables kept only in the repo-root `.env` were invisible.
 */
export function loadDotenv(fromDirname: string): void {
  const { packageRoot, repoRoot } = resolvePackageAndRepoRoots(fromDirname);
  const rootEnv = resolve(repoRoot, '.env');
  const pkgEnv = resolve(packageRoot, '.env');

  if (existsSync(rootEnv)) {
    config({ path: rootEnv });
  }
  if (existsSync(pkgEnv)) {
    config({ path: pkgEnv, override: true });
  }
}

function resolvePackageAndRepoRoots(fromDirname: string): {
  packageRoot: string;
  repoRoot: string;
} {
  if (basename(fromDirname) === 'dist') {
    return {
      packageRoot: resolve(fromDirname, '..'),
      repoRoot: resolve(fromDirname, '../../..'),
    };
  }

  return {
    packageRoot: fromDirname,
    repoRoot: resolve(fromDirname, '../..'),
  };
}
