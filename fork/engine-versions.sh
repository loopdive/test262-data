#!/usr/bin/env bash
# The newest versions of engines of fork/engines.json as JSON, { "<engine>": "<version>" }: fork/engine-versions.sh <engine ...>
# For the engines of test262.fyi these are the versions that it ran last. Needs GH_TOKEN.
set -euo pipefail

folder=$(dirname "$0")
official=$(curl -fsS --retry 5 --retry-all-errors https://raw.githubusercontent.com/test262-fyi/data/gh-pages/meta.json | jq -c .engines)

for engine in "$@"; do
  entry=$(jq -c --arg engine "$engine" '.engines[$engine] // error("no engine \($engine)")' "$folder/engines.json")
  npm=$(jq -r '.npm // empty' <<< "$entry")
  github=$(jq -r '.github // empty' <<< "$entry")
  if [ -n "$npm" ]; then version=$(npm view "$npm" version)
    elif [ -n "$github" ]; then version=$(gh api "repos/$github/releases/latest" --jq '.tag_name | ltrimstr("v")')
    else version=$(jq -r --arg engine "$engine" '.[$engine]' <<< "$official"); fi
  jq -nc --arg engine "$engine" --arg version "$version" '{($engine): $version}'
done | jq -sc 'add // {}'
