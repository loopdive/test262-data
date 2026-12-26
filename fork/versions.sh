#!/usr/bin/env bash
# What a run would use now, as name=value lines: fork/versions.sh <commit or branch of loopdive/js2>
set -euo pipefail

branch=$(git ls-remote https://github.com/loopdive/js2 "refs/heads/$1" | cut -f1)
# the published results of test262.fyi, and the tests that they are about
official=$(git ls-remote https://github.com/test262-fyi/data refs/heads/gh-pages | cut -f1)
revision=$(curl -fsS --retry 5 --retry-all-errors "https://raw.githubusercontent.com/test262-fyi/data/$official/meta.json" | jq -r .test262.revision)
test262=$(gh api "repos/tc39/test262/commits/$revision" --jq .sha)

echo "js2=${branch:-$1}"
echo "official=$official"
echo "test262=$test262"
