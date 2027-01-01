#!/bin/sh
# Packs both packages into the folder given, if npm doesn't have their version yet.
# Tells the GitHub Actions step whether it did, as the output "unpublished".
set -eu
out=$1
unpublished=false

if ls .changeset/*.md | grep -qv '/README\.md$'; then
  echo "Changesets are waiting for the next version, so there is nothing to publish."
else
  mkdir -p "$out"
  for package in tokens react; do
    id=$(node -p "const p = require('./packages/$package/package.json'); p.name + '@' + p.version")
    # Only a plain "not found" counts as unpublished; any other failure stops here.
    if answer=$(npm view "$id" version --json 2>&1); then
      if [ -n "$answer" ]; then
        echo "$id is already on npm."
        continue
      fi
    elif ! echo "$answer" | grep -q E404; then
      echo "$answer" >&2
      exit 1
    fi
    pnpm --dir "packages/$package" pack --pack-destination "$(pwd)/$out" >/dev/null
    unpublished=true
  done
fi

echo "unpublished=$unpublished" >> "${GITHUB_OUTPUT:-/dev/stdout}"
