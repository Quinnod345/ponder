#!/bin/sh
# Rebuilds the corpus: Uptime Kuma's server (MIT) at a fixed commit, plus plant.patch.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
dest=${1:-$HOME/.cache/ponder-bench/big/planted}
[ -e "$dest" ] && { echo "$dest already exists; remove it or pass another folder" >&2; exit 1; }
tmp=$(mktemp -d)
git clone -q --filter=blob:none https://github.com/louislam/uptime-kuma "$tmp"
git -C "$tmp" checkout -q d8e08ffb17a8ce7bfffaf362e303fb4f60be2048
mkdir -p "$dest/src"
cp -R "$tmp/server" "$dest/server"
cp "$tmp/src/util.ts" "$dest/src/"
cp "$tmp/package.json" "$tmp/LICENSE" "$dest/"
(cd "$dest" && patch -s -p1 < "$here/plant.patch")
echo "corpus written to $dest"
