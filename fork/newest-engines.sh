#!/usr/bin/env bash
# Downloads the newest results of the engines that .github/workflows/engines.yml runs: fork/newest-engines.sh <folder>
# They end up in <folder>/<engine>. An engine without results is left out. Needs GH_TOKEN and GH_REPO.
set -euo pipefail

mkdir -p "$1"
for engine in $(jq -r '.engines | keys[]' fork/engines.json); do
  id=$(gh api "repos/$GH_REPO/actions/artifacts?name=engine-$engine&per_page=100" --jq '[.artifacts[] | select(.expired | not)] | max_by(.created_at) | .id // empty')
  [ -n "$id" ] || continue
  gh api "repos/$GH_REPO/actions/artifacts/$id/zip" > "$RUNNER_TEMP/$engine.zip"
  unzip -q "$RUNNER_TEMP/$engine.zip" -d "$1/$engine"
done
