#!/usr/bin/env bash
set -euo pipefail

docker build -t moviex .
if docker container inspect next-moviex >/dev/null 2>&1; then
  docker stop next-moviex
fi
docker run --rm -d --name next-moviex -p 3000:3000 \
  -e TMDB_API_KEY -e TMDB_READ_TOKEN moviex
