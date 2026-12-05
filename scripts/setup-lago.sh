#!/bin/sh
set -eu
root=$(git rev-parse --show-toplevel)
dest="$root/integrations/lago"
revision=99e06950512566dc8fd7241eaf581e2a62deb678
if [ ! -e "$dest" ]; then
  mkdir -p "$root/integrations"
  git clone --no-checkout --no-recurse-submodules https://github.com/getlago/lago.git "$dest"
  git -C "$dest" checkout --detach "$revision"
fi
[ "$(git -C "$dest" rev-parse HEAD)" = "$revision" ] || { echo "Existing Lago checkout differs from the pinned revision." >&2; exit 1; }
exec "$dest/examples/agentic-ai-demo/run.sh" "$@"
