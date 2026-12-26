#!/usr/bin/env bash
# Downloads the newest artifact with a name, if there is one: fork/newest.sh <name> <folder>. Needs GH_TOKEN and GH_REPO.
set -euo pipefail

id=$(gh api "repos/$GH_REPO/actions/artifacts?name=$1&per_page=100" --jq '[.artifacts[] | select(.expired | not)] | max_by(.created_at) | .id // empty')
[ -n "$id" ] || exit 0
gh api "repos/$GH_REPO/actions/artifacts/$id/zip" > "$RUNNER_TEMP/$1.zip"
unzip -q "$RUNNER_TEMP/$1.zip" -d "$2"
