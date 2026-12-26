#!/usr/bin/env bash
# Downloads the newest results of the engines that .github/workflows/engines.yml runs: fork/newest-engines.sh <folder>
# They end up in <folder>/<engine>. An engine without results is left out. Needs GH_TOKEN and GH_REPO.
set -euo pipefail

mkdir -p "$1"
for engine in $(jq -r '.engines | keys[]' fork/engines.json); do bash fork/newest.sh "engine-$engine" "$1/$engine"; done
