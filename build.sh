#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
root=$PWD
revision=7d6d15f29979cd557232362909290060dbc22cdc
source_dir="$root/.build/Vencord"

if [[ ! -d "$source_dir/.git" ]]; then
    git init -q "$source_dir"
    git -C "$source_dir" remote add origin https://github.com/Vendicated/Vencord.git
fi
cd "$source_dir"
if ! git cat-file -e "$revision^{commit}" 2>/dev/null; then
    git fetch --depth=1 origin "$revision"
fi
git checkout --detach "$revision"
plugin=src/userplugins/displayServersAsChannels
mkdir -p "$plugin"
cp "$root/index.ts" "$root/style.css" "$plugin/"
pnpm install --frozen-lockfile
pnpm test:ts
pnpm buildStandalone --dev --disable-updater
grep -q DisplayServersAsChannels dist/vencordDesktopRenderer.js
mkdir -p "$root/dist"
cp dist/vencordDesktop* "$root/dist/"
printf 'Vesktop Vencord Location: %s/dist\n' "$root"
