#!/usr/bin/env bash
# Run the web app and its in-memory API together.
set -e
cd "$(dirname "$0")/web"

if [[ ! -x node_modules/.bin/vite ]]; then
  npm ci
fi

# Start the processes directly so cleanup can stop both without leaving npm children.
node scripts/fake-api.mjs 5555 &
api_pid=$!
PUBLIC_API_URL=http://localhost:5555/api/v1 node_modules/.bin/vite dev --port 5173 --strictPort &
web_pid=$!

cleanup() {
  kill "$api_pid" "$web_pid" 2>/dev/null || true
  wait
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
wait -n
