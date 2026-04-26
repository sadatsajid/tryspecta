#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v pnpm >/dev/null 2>&1; then
  echo "[dev-up] pnpm is not installed. Install pnpm first."
  exit 1
fi

if [[ -f .env ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
  echo "[dev-up] Loaded environment from .env"
fi

if [[ "${RESET_DB:-0}" == "1" ]]; then
  if command -v docker >/dev/null 2>&1; then
    echo "[dev-up] RESET_DB=1 set. Recreating local DB volumes..."
    docker compose down -v
  else
    echo "[dev-up] RESET_DB=1 requested but Docker is not installed."
    exit 1
  fi
fi

if [[ -z "${NEXTAUTH_SECRET:-}" ]]; then
  echo "[dev-up] NEXTAUTH_SECRET is required for Auth.js session encryption."
  echo "[dev-up] Add NEXTAUTH_SECRET to .env before running pnpm dev:up."
  exit 1
fi

if [[ "${NEXTAUTH_SECRET}" == "replace-with-a-long-random-secret" ]]; then
  echo "[dev-up] NEXTAUTH_SECRET is still using the placeholder value from .env.example."
  echo "[dev-up] Replace it with a real stable secret before running pnpm dev:up."
  exit 1
fi

if command -v docker >/dev/null 2>&1; then
  echo "[dev-up] Starting Postgres and Redis with docker compose..."
  docker compose up -d
else
  echo "[dev-up] Docker not found. Skipping docker compose startup."
fi

if [[ ! -d node_modules ]]; then
  echo "[dev-up] Installing dependencies..."
  pnpm install
fi

DEFAULT_DATABASE_URL="postgresql://postgres:postgres@localhost:5432/tryspecta?schema=public"
export DATABASE_URL="${DATABASE_URL:-$DEFAULT_DATABASE_URL}"

echo "[dev-up] Using DATABASE_URL (set)"
echo "[dev-up] Generating Prisma client..."
pnpm --filter @repo/api prisma:generate

echo "[dev-up] Applying Prisma migrations..."
set +e
MIGRATE_OUTPUT="$(pnpm --filter @repo/api prisma:migrate 2>&1)"
MIGRATE_EXIT_CODE=$?
set -e

if [[ $MIGRATE_EXIT_CODE -ne 0 ]]; then
  echo "$MIGRATE_OUTPUT"
  if [[ "$MIGRATE_OUTPUT" == *"P1000"* ]]; then
    echo "[dev-up] Database authentication failed (Prisma P1000)."
    echo "[dev-up] Fix options:"
    echo "  1) Set a valid DATABASE_URL in .env"
    echo "  2) Or reset local DB volume: RESET_DB=1 pnpm dev:up"
  fi
  exit $MIGRATE_EXIT_CODE
fi

if [[ "${SKIP_SEED:-0}" == "1" ]]; then
  echo "[dev-up] SKIP_SEED=1 set. Skipping database seed."
else
  echo "[dev-up] Seeding database..."
  pnpm --filter @repo/api prisma:seed
fi

echo "[dev-up] Starting web + api + worker..."
exec pnpm dev
