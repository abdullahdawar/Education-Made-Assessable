#!/usr/bin/env bash
set -euo pipefail
if [[ $# -lt 4 || $# -gt 5 ]]; then
  echo 'Usage: bash scripts/narration-profile.sh PROFILE ASSETS BUNDLE MANIFEST [0|1]' >&2
  echo 'The final argument opts into experimental local-review tracks (default 0).' >&2
  exit 2
fi
profile=$1
[[ $profile =~ ^[a-z][a-z0-9-]{0,31}$ && $profile != standard ]] || { echo 'Choose a non-standard profile name.' >&2; exit 2; }
experimental=${5:-0}
[[ $experimental == 0 || $experimental == 1 ]] || { echo 'Experimental must be 0 or 1.' >&2; exit 2; }
canonical() { python3 -c 'import os,sys; print(os.path.realpath(sys.argv[1]))' "$1"; }
assets=$(canonical "$2")
bundle=$(canonical "$3")
manifest=$(canonical "$4")
for path in "$assets" "$bundle" "$manifest"; do
  [[ $path != *$'\n'* && $path != *$'\r'* ]] || { echo 'Newlines in paths are not supported.' >&2; exit 2; }
done
[[ -d $assets && -r $bundle && -f $bundle && -r $manifest && -f $manifest ]] || { echo 'Assets, bundle or manifest is not accessible.' >&2; exit 2; }
root=$(cd "$(dirname "$0")/.." && pwd -P)
python3 "$root/scripts/narration-health.py" --assets "$assets" --bundle "$bundle" --manifest "$manifest"
umask 077
base="$HOME/.config/education-made-assessable/profiles"
mkdir -p "$base"
dir="$base/$profile"
mkdir "$dir" || { echo 'Profile exists; preserve it and choose a new name.' >&2; exit 2; }
printf '%s\n' "$assets" > "$dir/assets"
printf '%s\n' "$bundle" > "$dir/bundle"
printf '%s\n' "$manifest" > "$dir/manifest"
printf '%s\n' "$experimental" > "$dir/experimental"
echo "Profile $profile configured. Start with EMA_DEV_PROFILE=$profile bash scripts/dev.sh start"
