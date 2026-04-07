#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v pnpm >/dev/null 2>&1; then
  echo "[dev-up] pnpm is not installed. Install pnpm first."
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

echo "[dev-up] Starting web + api + worker..."
exec pnpm dev
